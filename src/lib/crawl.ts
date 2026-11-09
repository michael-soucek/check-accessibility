// Step 7a: choosing which pages of a site to scan.
//
// We can't scan a whole site (some have millions of pages, and each scan
// starts a browser), so a site scan checks a SAMPLE of up to N pages.
// The sample should be representative, not just the first N links:
// 10 blog posts tell you about one template, while the home page, a blog
// post, the contact form and a product page tell you about four.
// W3C's own evaluation method (WCAG-EM) recommends exactly this: a
// "structured sample" covering the different kinds of pages.
//
// Where candidate pages come from:
//   1. the links on the start page (read from the rendered page, step 7a in runScan)
//   2. the site's sitemap.xml, if it has one
// And we're a polite crawler: we follow the site's robots.txt rules.
//
// Pure functions, no network: unit-tested in crawl.test.ts.

// ---- robots.txt ------------------------------------------------------------

export type Robots = { allow: string[]; disallow: string[]; sitemaps: string[] };

/** The rules that apply to us: the "User-agent: *" group (we have no named group). */
export function parseRobots(text: string): Robots {
  const out: Robots = { allow: [], disallow: [], sitemaps: [] };
  let inStar = false; // inside a group that includes "User-agent: *"
  let lastWasAgent = false; // consecutive User-agent lines form one group
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "sitemap") {
      if (value) out.sitemaps.push(value);
      continue;
    }
    if (key === "user-agent") {
      if (!lastWasAgent) inStar = false;
      if (value === "*") inStar = true;
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!inStar) continue;
    if (key === "disallow" && value) out.disallow.push(value);
    if (key === "allow" && value) out.allow.push(value);
  }
  return out;
}

// A robots.txt path pattern: "*" matches anything, "$" anchors the end.
function patternMatch(pattern: string, path: string): boolean {
  const re = new RegExp(
    "^" +
      pattern
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&") // escape regex characters, including "$"…
        .replace(/\*/g, ".*")
        .replace(/\\\$$/, "$"), // …then turn a "$" at the very end back into "end of path"
  );
  return re.test(path);
}

/** Standard rule: the longest matching pattern wins; on a tie, Allow wins. */
export function robotsAllows(robots: Robots, pathAndQuery: string): boolean {
  let best = { len: -1, allow: true };
  for (const [list, allow] of [
    [robots.disallow, false],
    [robots.allow, true],
  ] as const) {
    for (const p of list) {
      if (!patternMatch(p, pathAndQuery)) continue;
      if (p.length > best.len || (p.length === best.len && allow)) best = { len: p.length, allow };
    }
  }
  return best.allow;
}

// ---- sitemap.xml -----------------------------------------------------------

/** Page URLs and nested sitemaps (a sitemap "index" lists other sitemaps). */
export function parseSitemap(xml: string): { urls: string[]; sitemaps: string[] } {
  const locs = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) =>
    m[1].replace(/&amp;/g, "&"),
  );
  return /<sitemapindex[\s>]/i.test(xml) ? { urls: [], sitemaps: locs } : { urls: locs, sitemaps: [] };
}

// ---- Which URLs are worth scanning -----------------------------------------

// Files that aren't web pages. (PDFs have their own checker.)
const NOT_A_PAGE =
  /\.(pdf|jpe?g|png|gif|webp|svg|ico|avif|mp4|webm|mov|mp3|wav|zip|gz|tar|rar|7z|dmg|exe|docx?|xlsx?|pptx?|csv|json|xml|rss|atom|txt|css|js|woff2?|ttf)$/i;
// Links that DO something rather than show a page. A scanner must never click "log out" or "empty cart".
const ACTION = /(log-?out|sign-?out|logoff|wp-login|wp-admin|\/cart\/(add|remove|clear)|add-to-cart|unsubscribe|delete|\/print\/?$)/i;
// Query parameters that only track visits; the page is the same without them.
const TRACKING = /^(utm_|fbclid$|gclid$|mc_|ref$|_ga$)/i;

/** A clean, comparable URL if it's a same-site page worth scanning, else null. */
export function candidate(raw: string, host: string): string | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.hostname.toLowerCase() !== host.toLowerCase()) return null;
  if (u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return null;
  if (NOT_A_PAGE.test(u.pathname) || ACTION.test(u.pathname + u.search)) return null;
  u.hash = "";
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href;
}

/** The folder a page is in: /shop/item/12 -> /shop/item/, /about -> /, / -> / */
export function folderOf(href: string): string {
  const path = new URL(href).pathname;
  return path.slice(0, path.lastIndexOf("/") + 1) || "/";
}

/**
 * A page's "template group": what kind of page it probably is, guessed from
 * its address, relative to a base folder. /blog/2024/my-post and
 * /blog/2023/other share "blog/3" (first folder + depth); /contact is
 * "contact/1"; the base folder's own index page is "/".
 */
export function templateGroup(href: string, base = "/"): string {
  let path = new URL(href).pathname;
  if (path.toLowerCase().startsWith(base.toLowerCase())) path = path.slice(base.length);
  const parts = path.split("/").filter(Boolean);
  return parts.length ? `${parts[0].toLowerCase()}/${parts.length}` : "/";
}

/**
 * Choose up to `limit` pages: the start page first, then a structured sample.
 *
 * 1. Pages in the start page's own folder (and below) come first. If someone
 *    starts at example.com/shop/, they mean the shop, not the legal notice.
 *    Other pages of the site only fill the places left over.
 * 2. Within each of those, one page from each template group in turn
 *    (round-robin), so the sample covers as many kinds of page as possible.
 *    Within a group, earlier candidates win (links on the start page come
 *    first: they're what the site itself thinks is important).
 */
export function pickPages(start: string, candidates: string[], limit: number, robots?: Robots): string[] {
  const base = folderOf(start);
  const seen = new Set([start]);
  const inside = new Map<string, string[]>();
  const outside = new Map<string, string[]>();
  for (const c of candidates) {
    if (seen.has(c)) continue;
    seen.add(c);
    const u = new URL(c);
    if (robots && !robotsAllows(robots, u.pathname + u.search)) continue;
    const isInside = u.pathname.toLowerCase().startsWith(base.toLowerCase());
    const groups = isInside ? inside : outside;
    const g = templateGroup(c, isInside ? base : "/");
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(c);
  }
  const picked = [start];
  for (const groups of [inside, outside]) {
    const queues = [...groups.values()];
    while (picked.length < limit && queues.some((q) => q.length)) {
      for (const q of queues) {
        if (picked.length >= limit) break;
        const next = q.shift();
        if (next) picked.push(next);
      }
    }
  }
  return picked;
}
