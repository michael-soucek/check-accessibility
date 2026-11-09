// A signed-in user's scans, newest first, for the account page.

import { statements } from "./db";
import { readReport } from "./jobs";

export type HistoryItem = {
  kind: "page" | "site";
  id: string;
  url: string;
  status: string;
  createdAt: number;
  score: number | null; // page scans only (a site's average is on its own page)
  pages?: number; // site scans
};

const sql = statements((db) => ({
  pages: db.prepare(
    `SELECT id, url, status, created_at FROM scans WHERE user_id = ? AND site_id IS NULL ORDER BY created_at DESC LIMIT 50`,
  ),
  sites: db.prepare(
    `SELECT s.id, s.url, s.status, s.created_at, (SELECT COUNT(*) FROM scans WHERE site_id = s.id) AS pages
     FROM sites s WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT 50`,
  ),
}));

type Row = { id: string; url: string; status: string; created_at: number; pages?: number };

export async function history(userId: string): Promise<HistoryItem[]> {
  const pages = await Promise.all(
    (sql().pages.all(userId) as Row[]).map(async (r) => ({
      kind: "page" as const,
      id: r.id,
      url: r.url,
      status: r.status,
      createdAt: r.created_at,
      score: r.status === "done" ? ((await readReport(r.id))?.score?.value ?? null) : null,
    })),
  );
  const sites = (sql().sites.all(userId) as Row[]).map((r) => ({
    kind: "site" as const,
    id: r.id,
    url: r.url,
    status: r.status,
    createdAt: r.created_at,
    score: null,
    pages: Number(r.pages),
  }));
  return [...pages, ...sites].sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
}
