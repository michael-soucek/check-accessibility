// Next.js calls register() once when the server starts. We use it to start
// the scan worker straight away, so scans that were queued before a restart
// carry on without waiting for someone to visit the site.

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Site scans listen for finished pages; hook them up BEFORE the worker
    // starts, so pages finishing right after a restart aren't missed.
    const { startSites } = await import("@/server/sites");
    startSites();
    const { startWorker } = await import("@/server/jobs");
    startWorker();
  }
}
