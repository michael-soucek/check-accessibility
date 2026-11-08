// GET /api/scans/:id/shots/:name  - one highlighted screenshot from a scan.
// Both parts come from the URL, so they're strictly validated: otherwise
// "../../../etc/passwd" style names could read any file on the server
// (a "path traversal" attack).

import { readFile } from "node:fs/promises";
import path from "node:path";
import { SCANS_DIR } from "@/server/jobs";

export async function GET(_req: Request, ctx: RouteContext<"/api/scans/[id]/shots/[name]">) {
  const { id, name } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[a-z0-9-]+\.png$/.test(name)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const file = await readFile(path.join(SCANS_DIR, id, "shots", name));
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
