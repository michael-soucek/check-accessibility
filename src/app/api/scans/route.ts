// POST /api/scans  - start a single-page scan.
// Body: { url, version, level, bestPractice }. Checks: src/server/scanRequest.ts.

import { createJob } from "@/server/jobs";
import { checkScanRequest } from "@/server/scanRequest";
import { currentUser } from "@/server/auth";

export async function POST(request: Request) {
  const checked = await checkScanRequest(request);
  if (checked instanceof Response) return checked;
  // Queue the scan and tell the browser where to watch it.
  const user = await currentUser(); // signed in: the scan goes in your history
  const job = createJob(checked.url.href, checked.options, null, user?.id ?? null);
  return Response.json({ id: job.id }, { status: 202 });
}
