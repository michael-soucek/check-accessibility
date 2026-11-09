// GET/PUT /api/checklist/:scanId  - your checklist answers for one scan,
// saved to your account (step 8 stored them only in the browser).

import { statements } from "@/server/db";
import { currentUser, fromOurSite } from "@/server/auth";
import { readReport } from "@/server/jobs";
import { cleanAnswers } from "@/lib/manualReview";

const sql = statements((db) => ({
  get: db.prepare(`SELECT answers FROM checklist_answers WHERE user_id = ? AND scan_id = ?`),
  put: db.prepare(
    `INSERT INTO checklist_answers (user_id, scan_id, answers, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, scan_id) DO UPDATE SET answers = excluded.answers, updated_at = excluded.updated_at`,
  ),
}));

const noStore = { "Cache-Control": "no-store" };

export async function GET(_req: Request, ctx: RouteContext<"/api/checklist/[id]">) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });
  const { id } = await ctx.params;
  const row = sql().get.get(user.id, id) as { answers: string } | undefined;
  return Response.json({ answers: row ? JSON.parse(row.answers) : null }, { headers: noStore });
}

export async function PUT(request: Request, ctx: RouteContext<"/api/checklist/[id]">) {
  if (!fromOurSite(request)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });
  const { id } = await ctx.params;
  const report = await readReport(id); // also rejects ids that aren't real scans
  if (!report) return Response.json({ error: "Scan not found." }, { status: 404 });

  const text = await request.text();
  if (text.length > 300_000) return Response.json({ error: "Too large." }, { status: 413 });
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return Response.json({ error: "Not valid JSON." }, { status: 400 });
  }
  // Never store what the browser sent as-is: keep only well-formed answers for real criteria.
  const answers = cleanAnswers(raw, new Set(report.criteria.map((c) => c.num)));
  sql().put.run(user.id, id, JSON.stringify(answers), Date.now());
  return Response.json({ ok: true });
}
