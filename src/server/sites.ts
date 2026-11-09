// Step 7a: site scans.
//
// How one runs:
//   1. createSite: save the site row, queue the START page as an ordinary
//      scan, and (at the same time) fetch robots.txt and the sitemap.
//   2. When the start page is scanned, we know the site's real address
//      (after redirects) and its links. Pick a representative sample
//      (crawl.ts) and queue those pages, also as ordinary scans.
//   3. When every page has finished, the site is done.
//
// `advance()` does steps 2 and 3. It's safe to call any number of times
// (after each page finishes, and whenever someone views the progress), so
// a server restart in the middle never leaves a site stuck.

import { randomUUID } from "node:crypto";
import { candidate, parseRobots, parseSitemap, pickPages, type Robots } from "@/lib/crawl";
import type { ScanOptions } from "@/lib/runScan";
import { summarizeSite, type SitePage } from "@/lib/siteReport";
import { statements } from "./db";
import { createJob, onJobFinished, readReport } from "./jobs";
import { safeFetchText } from "./safeFetch";

export const SITE_PAGE_LIMIT = 10; // each page is a full browser scan; 10 is ~2-4 minutes

type Discovery = { robots: Robots; sitemapUrls: string[] };
type SiteRow = {
  id: string;
  url: string;
  options: string;
  page_limit: number;
  user_id: string | null;
  status: "running" | "done" | "error";
  error: string | null;
  discovery: string | null;
  expanded: number;
  created_at: number;
};
type PageRow = { id: string; url: string; status: SitePage["status"]; error: string | null };

const sql = statements((db) => ({
  insert: db.prepare(
    `INSERT INTO sites (id, url, options, page_limit, status, created_at, user_id) VALUES (?, ?, ?, ?, 'running', ?, ?)`,
  ),
  get: db.prepare(`SELECT * FROM sites WHERE id = ?`),
  pages: db.prepare(`SELECT id, url, status, error FROM scans WHERE site_id = ? ORDER BY created_at, id`),
  saveDiscovery: db.prepare(`UPDATE sites SET discovery = ? WHERE id = ?`),
  // Only one caller can flip 0 -> 1, so pages are never queued twice.
  markExpanded: db.prepare(`UPDATE sites SET expanded = 1 WHERE id = ? AND expanded = 0`),
  finish: db.prepare(`UPDATE sites SET status = ?, error = ?, finished_at = ? WHERE id = ? AND status = 'running'`),
}));

// robots.txt + sitemap fetches in progress, so step 2 can wait for them.
const g = globalThis as unknown as { __discovering?: Map<string, Promise<Discovery>>; __sitesHooked?: boolean };
g.__discovering ??= new Map();

export function createSite(url: string, options: ScanOptions, userId: string | null = null): string {
  hook();
  const id = randomUUID();
  sql().insert.run(id, url, JSON.stringify(options), SITE_PAGE_LIMIT, Date.now(), userId);
  createJob(url, options, id, userId);
  const p = discover(url).then((d) => {
    sql().saveDiscovery.run(JSON.stringify(d), id);
    return d;
  });
  g.__discovering!.set(id, p);
  p.finally(() => setTimeout(() => g.__discovering!.delete(id), 60_000));
  return id;
}

/** robots.txt rules and up to 1,000 page addresses from the sitemap(s). */
async function discover(start: string): Promise<Discovery> {
  const origin = new URL(start).origin;
  const robots = parseRobots((await safeFetchText(`${origin}/robots.txt`, 500_000)) ?? "");
  const queue = robots.sitemaps.length ? robots.sitemaps.slice(0, 3) : [`${origin}/sitemap.xml`];
  const sitemapUrls: string[] = [];
  let fetches = 0;
  while (queue.length && fetches < 4 && sitemapUrls.length < 1000) {
    const xml = await safeFetchText(queue.shift()!);
    fetches++;
    if (!xml) continue;
    const { urls, sitemaps } = parseSitemap(xml);
    sitemapUrls.push(...urls.slice(0, 1000 - sitemapUrls.length));
    queue.push(...sitemaps.slice(0, 2)); // a sitemap index: look at its first couple of sitemaps
  }
  return { robots, sitemapUrls };
}

/** Called once at server start (src/instrumentation.ts). */
export function startSites() {
  hook();
}

function hook() {
  if (g.__sitesHooked) return;
  g.__sitesHooked = true;
  onJobFinished((job) => {
    if (job.siteId) void advance(job.siteId);
  });
}

const busy = new Set<string>();

/** Move a site scan forward if it can be. Idempotent. */
export async function advance(siteId: string): Promise<void> {
  hook();
  if (busy.has(siteId)) return;
  busy.add(siteId);
  try {
    const site = sql().get.get(siteId) as SiteRow | undefined;
    if (!site || site.status !== "running") return;
    const pages = sql().pages.all(siteId) as PageRow[];
    const startPage = pages[0];
    if (!startPage) return;

    if (!site.expanded) {
      if (startPage.status === "error") {
        sql().finish.run("error", startPage.error ?? "The start page couldn’t be scanned.", Date.now(), siteId);
        return;
      }
      if (startPage.status !== "done") return; // wait for it
      const report = await readReport(startPage.id);
      if (!report) return;
      const discovery: Discovery = site.discovery
        ? JSON.parse(site.discovery)
        : await (g.__discovering!.get(siteId) ?? discover(site.url));
      if (sql().markExpanded.run(siteId).changes === 0) return; // someone else just did it

      const host = new URL(report.finalUrl).hostname;
      const start = candidate(report.finalUrl, host) ?? report.finalUrl;
      const found = [...(report.links ?? []), ...discovery.sitemapUrls]
        .map((u) => candidate(u, host))
        .filter((u): u is string => u !== null);
      const sample = pickPages(start, found, site.page_limit, discovery.robots).slice(1);
      const options = JSON.parse(site.options) as ScanOptions;
      for (const u of sample) createJob(u, options, siteId, site.user_id);
      if (sample.length === 0) sql().finish.run("done", null, Date.now(), siteId);
      return;
    }

    if (pages.every((p) => p.status === "done" || p.status === "error")) {
      sql().finish.run("done", null, Date.now(), siteId);
    }
  } finally {
    busy.delete(siteId);
  }
}

export type SiteView = {
  id: string;
  url: string;
  options: ScanOptions;
  status: SiteRow["status"];
  error: string | null;
  expanded: boolean;
  createdAt: number;
  pages: SitePage[];
};

/** Everything the site page needs. Reads the finished page reports from disk. */
export async function getSite(id: string, withReports = true): Promise<SiteView | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const site = sql().get.get(id) as SiteRow | undefined;
  if (!site) return null;
  const rows = sql().pages.all(id) as PageRow[];
  const pages: SitePage[] = await Promise.all(
    rows.map(async (r) => ({
      scanId: r.id,
      url: r.url,
      status: r.status,
      error: r.error,
      report: withReports && r.status === "done" ? await readReport(r.id) : null,
    })),
  );
  return {
    id,
    url: site.url,
    options: JSON.parse(site.options),
    status: site.status,
    error: site.error,
    expanded: !!site.expanded,
    createdAt: site.created_at,
    pages,
  };
}

export { summarizeSite };
