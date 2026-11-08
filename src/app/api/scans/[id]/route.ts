// GET /api/scans/:id  - status and progress of one scan (the page polls this).

import { getJob, readReport } from "@/server/jobs";

export async function GET(_req: Request, ctx: RouteContext<"/api/scans/[id]">) {
  const { id } = await ctx.params;
  const job = getJob(id);
  if (job) {
    return Response.json(
      { status: job.status, progress: job.progress, position: job.position, error: job.error },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  // Not in memory (e.g. the server restarted) but maybe finished earlier.
  if (await readReport(id)) return Response.json({ status: "done", progress: "Finished", position: 0, error: null });
  return Response.json({ error: "Scan not found." }, { status: 404 });
}
