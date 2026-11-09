// GET /api/sites/:id  - progress of a site scan (the progress page polls this).

import { advance, getSite } from "@/server/sites";

export async function GET(_req: Request, ctx: RouteContext<"/api/sites/[id]">) {
  const { id } = await ctx.params;
  let site = await getSite(id, false);
  if (!site) return Response.json({ error: "Site scan not found." }, { status: 404 });
  if (site.status === "running") {
    await advance(id); // also repairs a scan interrupted by a server restart
    site = (await getSite(id, false))!;
  }
  const finished = site.pages.filter((p) => p.status === "done" || p.status === "error").length;
  const current = site.pages.find((p) => p.status === "running");
  return Response.json(
    {
      status: site.status,
      error: site.error,
      pagesTotal: site.expanded ? site.pages.length : null, // unknown until the start page is scanned
      pagesFinished: finished,
      current: current?.url ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
