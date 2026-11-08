// A simple in-memory job queue for scans.
//
// Why a queue at all? A scan takes 10-30 seconds and starts a whole browser,
// which uses a lot of memory. If 50 people click "Check" at once we can't run
// 50 browsers. So each request becomes a JOB: it waits its turn, at most
// MAX_CONCURRENT run at the same time, and the page polls for progress.
//
// Why in memory? It's the simplest thing that works on one machine, so this
// step stays about the idea. Its limits (jobs lost on restart, can't spread
// across several servers) are why the next step moves jobs into a database
// and scans into a separate worker process.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { runScan, ScanError, type ScanOptions, type ScanReport } from "@/lib/runScan";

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
export const SCANS_DIR = path.join(process.cwd(), "data", "scans");

// Store state on globalThis so Next.js hot-reloading in development
// doesn't wipe the queue every time a file changes.
const g = globalThis as unknown as { __jobs?: Map<string, Job>; __queue?: string[]; __running?: number };
const jobs = (g.__jobs ??= new Map());
const queue = (g.__queue ??= []);
g.__running ??= 0;

export function createJob(url: string, options: ScanOptions): Job {
  const job: Job = {
    id: randomUUID(), // unguessable, so people can't browse each other's scans
    url,
    options,
    status: "queued",
    progress: "Waiting to start",
    position: queue.length + 1,
    error: null,
    createdAt: Date.now(),
  };
  jobs.set(job.id, job);
  queue.push(job.id);
  pump();
  return job;
}

export function getJob(id: string): Job | undefined {
  const job = jobs.get(id);
  if (job?.status === "queued") job.position = queue.indexOf(id) + 1;
  return job;
}

// Start queued jobs while there's capacity.
function pump() {
  while (g.__running! < MAX_CONCURRENT && queue.length > 0) {
    const id = queue.shift()!;
    const job = jobs.get(id);
    if (!job) continue;
    g.__running!++;
    run(job).finally(() => {
      g.__running!--;
      pump();
    });
  }
}

async function run(job: Job) {
  job.status = "running";
  job.position = 0;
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
      runScan(job.url, outDir, job.options, { onProgress: (m) => (job.progress = m) }),
      timeout,
    ]);
    // Save to disk so a finished report survives a server restart.
    await writeFile(path.join(outDir, "report.json"), JSON.stringify(report));
    job.status = "done";
    job.progress = "Finished";
  } catch (e) {
    job.status = "error";
    // Only show messages we wrote ourselves; never leak internal errors to visitors.
    job.error = e instanceof ScanError ? e.message : "Something went wrong while scanning this page.";
    if (!(e instanceof ScanError)) console.error(`Scan ${job.id} failed:`, e);
  } finally {
    clearTimeout(timer);
  }
}

/** Read a finished report from disk (works even after a restart). */
export async function readReport(id: string): Promise<ScanReport | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null; // ids are UUIDs; refuse anything else
  try {
    return JSON.parse(await readFile(path.join(SCANS_DIR, id, "report.json"), "utf8"));
  } catch {
    return null;
  }
}
