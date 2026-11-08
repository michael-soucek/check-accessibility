// The scan queue, stored in SQLite (see db.ts).
//
// Why a queue at all? A scan takes 10-30 seconds and starts a whole browser,
// which uses a lot of memory. If 50 people click "Check" at once we can't run
// 50 browsers. So each request becomes a JOB: it waits its turn, at most
// MAX_CONCURRENT run at the same time, and the page polls for progress.
//
// Why in the database instead of memory (step 3)? So nothing is lost when
// the server restarts: queued scans are still queued afterwards, a scan that
// was cut off half-way is started again, and old links keep working.
//
// Life of a job:   queued ──claim──▶ running ──▶ done | error
//                     ▲                 │
//                     └── server restarted mid-scan (retried once)

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { runScan, ScanError, type ScanOptions, type ScanReport } from "@/lib/runScan";
import { statements } from "./db";

export type JobStatus = "queued" | "running" | "done" | "error";

export type Job = {
  id: string;
  url: string;
  options: ScanOptions;
  status: JobStatus;
  progress: string; // human-readable, shown on the page
  position: number; // place in the queue (0 = running or finished)
  error: string | null;
  createdAt: number;
};

const MAX_CONCURRENT = 2;
const SCAN_TIMEOUT_MS = 90_000; // hard limit per scan, whatever happens inside
const MAX_ATTEMPTS = 2; // a page that keeps killing the server gets one retry, not an endless loop
const KEEP_DAYS = 30; // reports and screenshots are deleted after this, so the disk never fills up
export const SCANS_DIR = path.join(process.cwd(), "data", "scans");

type Row = {
  id: string;
  url: string;
  options: string;
  status: JobStatus;
  progress: string;
  error: string | null;
  attempts: number;
  created_at: number;
};

const toJob = (r: Row, position = 0): Job => ({
  id: r.id,
  url: r.url,
  options: JSON.parse(r.options),
  status: r.status,
  progress: r.progress,
  position,
  error: r.error,
  createdAt: r.created_at,
});

// Prepared statements: the SQL is parsed once, then reused with different
// values. The "?" placeholders also make SQL injection impossible, because
// values are never pasted into the SQL text.
const sql = statements((db) => ({
  insert: db.prepare(
    `INSERT INTO scans (id, url, options, status, progress, created_at)
     VALUES (?, ?, ?, 'queued', 'Waiting to start', ?)`,
  ),
  get: db.prepare(`SELECT * FROM scans WHERE id = ?`),
  position: db.prepare(
    `SELECT COUNT(*) AS n FROM scans WHERE status = 'queued' AND (created_at < ? OR (created_at = ? AND id <= ?))`,
  ),
  // Take the oldest queued scan and mark it running in ONE statement, so two
  // scanners can never pick up the same job.
  claim: db.prepare(
    `UPDATE scans SET status = 'running', progress = 'Starting', attempts = attempts + 1, started_at = ?
     WHERE id = (SELECT id FROM scans WHERE status = 'queued' ORDER BY created_at, id LIMIT 1)
     RETURNING *`,
  ),
  progress: db.prepare(`UPDATE scans SET progress = ? WHERE id = ?`),
  done: db.prepare(`UPDATE scans SET status = 'done', progress = 'Finished', finished_at = ? WHERE id = ?`),
  failed: db.prepare(`UPDATE scans SET status = 'error', error = ?, finished_at = ? WHERE id = ?`),
  // After a restart: anything still "running" was cut off.
  giveUp: db.prepare(
    `UPDATE scans SET status = 'error', finished_at = ?,
       error = 'This page stopped our scanner twice, so we gave up. It may be too large or complex to scan.'
     WHERE status = 'running' AND attempts >= ?`,
  ),
  requeue: db.prepare(`UPDATE scans SET status = 'queued', progress = 'Waiting to start' WHERE status = 'running'`),
  old: db.prepare(`SELECT id FROM scans WHERE created_at < ? AND status IN ('done','error')`),
  remove: db.prepare(`DELETE FROM scans WHERE id = ?`),
}));

const g = globalThis as unknown as { __running?: number; __workerStarted?: boolean };
g.__running ??= 0;

export function createJob(url: string, options: ScanOptions): Job {
  const id = randomUUID(); // unguessable, so people can't browse each other's scans
  sql().insert.run(id, url, JSON.stringify(options), Date.now());
  pump();
  return getJob(id)!;
}

export function getJob(id: string): Job | undefined {
  const row = sql().get.get(id) as Row | undefined;
  if (!row) return undefined;
  const position =
    row.status === "queued"
      ? Number((sql().position.get(row.created_at, row.created_at, row.id) as { n: number }).n)
      : 0;
  return toJob(row, position);
}

/** Called once when the server boots (see src/instrumentation.ts). */
export function startWorker() {
  if (g.__workerStarted) return;
  g.__workerStarted = true;
  // Recover from a restart: scans cut off mid-way go back in the queue,
  // unless they've already been tried MAX_ATTEMPTS times.
  sql().giveUp.run(Date.now(), MAX_ATTEMPTS);
  sql().requeue.run();
  pump();
  cleanUp();
  setInterval(cleanUp, 6 * 60 * 60 * 1000).unref(); // every 6 hours
}

// Start queued jobs while there's capacity.
function pump() {
  while (g.__running! < MAX_CONCURRENT) {
    const row = sql().claim.get(Date.now()) as Row | undefined;
    if (!row) return; // queue is empty
    g.__running!++;
    run(toJob(row)).finally(() => {
      g.__running!--;
      pump();
    });
  }
}

async function run(job: Job) {
  const outDir = path.join(SCANS_DIR, job.id);
  await mkdir(outDir, { recursive: true });

  let timer: NodeJS.Timeout | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new ScanError("timeout", "The scan took longer than 90 seconds and was stopped.")),
        SCAN_TIMEOUT_MS,
      );
    });
    const report = await Promise.race([
      runScan(job.url, outDir, job.options, { onProgress: (m) => sql().progress.run(m, job.id) }),
      timeout,
    ]);
    // The report itself is a file next to its screenshots; the database
    // only holds the job's status. (Reports are large and only ever read whole.)
    await writeFile(path.join(outDir, "report.json"), JSON.stringify(report));
    sql().done.run(Date.now(), job.id);
  } catch (e) {
    // Only show messages we wrote ourselves; never leak internal errors to visitors.
    const message = e instanceof ScanError ? e.message : "Something went wrong while scanning this page.";
    if (!(e instanceof ScanError)) console.error(`Scan ${job.id} failed:`, e);
    sql().failed.run(message, Date.now(), job.id);
  } finally {
    clearTimeout(timer);
  }
}

/** Delete scans older than KEEP_DAYS, with their report and screenshots. */
async function cleanUp() {
  const cutoff = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  for (const { id } of sql().old.all(cutoff) as { id: string }[]) {
    await rm(path.join(SCANS_DIR, id), { recursive: true, force: true });
    sql().remove.run(id);
  }
}

/** Read a finished report from disk. */
export async function readReport(id: string): Promise<ScanReport | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null; // ids are UUIDs; refuse anything else
  try {
    return JSON.parse(await readFile(path.join(SCANS_DIR, id, "report.json"), "utf8"));
  } catch {
    return null;
  }
}
