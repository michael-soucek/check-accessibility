// POST /api/sites  - start a site scan (up to SITE_PAGE_LIMIT pages).
// Same checks, in the same order, as POST /api/scans; the shared part lives
// in src/server/scanRequest.ts.

import { createSite } from "@/server/sites";
import { checkScanRequest } from "@/server/scanRequest";
import { currentUser } from "@/server/auth";

const SITE_COST = 5; // counts as 5 single-page scans for the rate limit

export async function POST(request: Request) {
  const checked = await checkScanRequest(request, SITE_COST);
  if (checked instanceof Response) return checked;
  const user = await currentUser();
  const id = createSite(checked.url.href, checked.options, user?.id ?? null);
  return Response.json({ id }, { status: 202 });
}
