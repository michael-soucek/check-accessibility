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
import { imageSize, runScan, ScanError, type ScanOptions, type ScanReport } from "@/lib/runScan";
import { KEEP_DAYS, KEEP_DAYS_SIGNED_IN } from "@/lib/retention"; // deleted after this, so the disk never fills up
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
  siteId: string | null; // set when this page is part of a site scan (step 7a)
};

const MAX_CONCURRENT = 2;
// Site scans queue up to 10 pages at once. If they could use both slots, one
// site scan would make everyone else wait minutes. So: single-page scans go
// first, and site pages may only ever use ONE of the slots.
const MAX_SITE_PAGES_AT_ONCE = 1;
const SCAN_TIMEOUT_MS = 90_000; // hard limit per scan, whatever happens inside
const MAX_ATTEMPTS = 2; // a page that keeps killing the server gets one retry, not an endless loop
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
  site_id: string | null;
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
  siteId: r.site_id ?? null,
});

// Prepared statements: the SQL is parsed once, then reused with different
// values. The "?" placeholders also make SQL injection impossible, because
// values are never pasted into the SQL text.
const sql = statements((db) => ({
  insert: db.prepare(
    `INSERT INTO scans (id, url, options, status, progress, created_at, site_id, user_id)
     VALUES (?, ?, ?, 'queued', 'Waiting to start', ?, ?, ?)`,
  ),
  get: db.prepare(`SELECT * FROM scans WHERE id = ?`),
  // Place in line for a single-page scan: only single-page scans go before it.
  position: db.prepare(
    `SELECT COUNT(*) AS n FROM scans WHERE status = 'queued' AND site_id IS NULL
       AND (created_at < ? OR (created_at = ? AND id <= ?))`,
  ),
  // Take the next queued scan and mark it running in ONE statement, so two
  // scanners can never pick up the same job. Single-page scans first.
  claimAny: db.prepare(
    `UPDATE scans SET status = 'running', progress = 'Starting', attempts = attempts + 1, started_at = ?
     WHERE id = (SELECT id FROM scans WHERE status = 'queued'
                 ORDER BY site_id IS NOT NULL, created_at, id LIMIT 1)
     RETURNING *`,
  ),
  claimSingle: db.prepare(
    `UPDATE scans SET status = 'running', progress = 'Starting', attempts = attempts + 1, started_at = ?
     WHERE id = (SELECT id FROM scans WHERE status = 'queued' AND site_id IS NULL
                 ORDER BY created_at, id LIMIT 1)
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
  // Anonymous scans are kept KEEP_DAYS; scans belonging to an account, KEEP_DAYS_SIGNED_IN.
  old: db.prepare(
    `SELECT id FROM scans WHERE status IN ('done','error')
       AND ((user_id IS NULL AND created_at < ?) OR created_at < ?)`,
  ),
  remove: db.prepare(`DELETE FROM scans WHERE id = ?`),
  oldSites: db.prepare(`DELETE FROM sites WHERE (user_id IS NULL AND created_at < ?) OR created_at < ?`),
}));

const g = globalThis as unknown as {
  __running?: number;
  __runningSite?: number;
  __workerStarted?: boolean;
  __finishedListeners?: ((job: Job, report: ScanReport | null) => void)[];
};
g.__running ??= 0;
g.__runningSite ??= 0;
g.__finishedListeners ??= [];

/** Site scans (sites.ts) listen here to queue more pages and to notice when they're complete. */
export function onJobFinished(fn: (job: Job, report: ScanReport | null) => void) {
  g.__finishedListeners!.push(fn);
}

export function createJob(url: string, options: ScanOptions, siteId: string | null = null, userId: string | null = null): Job {
  const id = randomUUID(); // unguessable, so people can't browse each other's scans
  sql().insert.run(id, url, JSON.stringify(options), Date.now(), siteId, userId);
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
    const claim = g.__runningSite! < MAX_SITE_PAGES_AT_ONCE ? sql().claimAny : sql().claimSingle;
    const row = claim.get(Date.now()) as Row | undefined;
    if (!row) return; // nothing (allowed) is waiting
    const job = toJob(row);
    g.__running!++;
    if (job.siteId) g.__runningSite!++;
    run(job).finally(() => {
      g.__running!--;
      if (job.siteId) g.__runningSite!--;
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
    finished(job, report);
  } catch (e) {
    // Only show messages we wrote ourselves; never leak internal errors to visitors.
    const message = e instanceof ScanError ? e.message : "Something went wrong while scanning this page.";
    if (!(e instanceof ScanError)) console.error(`Scan ${job.id} failed:`, e);
    sql().failed.run(message, Date.now(), job.id);
    finished(job, null);
  } finally {
    clearTimeout(timer);
  }
}

function finished(job: Job, report: ScanReport | null) {
  for (const fn of g.__finishedListeners!) {
    try {
      fn(job, report);
    } catch (e) {
      console.error("Finished-listener failed:", e);
    }
  }
}

/** Delete scans older than KEEP_DAYS, with their report and screenshots. */
async function cleanUp() {
  const day = 24 * 60 * 60 * 1000;
  const cutoff = Date.now() - KEEP_DAYS * day;
  const cutoffSignedIn = Date.now() - KEEP_DAYS_SIGNED_IN * day;
  for (const { id } of sql().old.all(cutoff, cutoffSignedIn) as { id: string }[]) {
    await rm(path.join(SCANS_DIR, id), { recursive: true, force: true });
    sql().remove.run(id);
  }
  sql().oldSites.run(cutoff, cutoffSignedIn);
}

/** Read a finished report from disk. */
export async function readReport(id: string): Promise<ScanReport | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null; // ids are UUIDs; refuse anything else
  let report: ScanReport;
  try {
    report = JSON.parse(await readFile(path.join(SCANS_DIR, id, "report.json"), "utf8"));
  } catch {
    return null;
  }
  // Reports saved before screenshots carried their size: read it from the PNG,
  // so the page reserves each image's space and nothing jumps while they load.
  const missing = report.issues
    .flatMap((i) => i.instances)
    .filter((inst) => inst.screenshotSize === undefined && /^shots\/[\w.-]+\.png$/.test(inst.screenshot ?? ""));
  await Promise.all(
    missing.map(async (inst) => {
      inst.screenshotSize = await imageSize(path.join(SCANS_DIR, id, inst.screenshot!));
    }),
  );
  return report;
}
