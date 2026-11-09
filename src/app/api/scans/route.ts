// POST /api/scans  - start a single-page scan.
// Body: { url, version, level, bestPractice }. Checks: src/server/scanRequest.ts.

import { createJob } from "@/server/jobs";
import { checkScanRequest } from "@/server/scanRequest";

export async function POST(request: Request) {
  const checked = await checkScanRequest(request);
  if (checked instanceof Response) return checked;
  // Queue the scan and tell the browser where to watch it.
  const job = createJob(checked.url.href, checked.options);
  return Response.json({ id: job.id }, { status: 202 });
}
