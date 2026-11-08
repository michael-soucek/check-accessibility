// Next.js calls register() once when the server starts. We use it to start
// the scan worker straight away, so scans that were queued before a restart
// carry on without waiting for someone to visit the site.

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startWorker } = await import("@/server/jobs");
    startWorker();
  }
}
