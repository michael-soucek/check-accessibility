// Protecting the sites being scanned, not just our own server.
//
// rateLimit.ts limits each VISITOR. That alone doesn't stop many visitors
// (or one person on many IP addresses) aiming the scanner at the same site
// again and again, and every scan visits that site from our server. So:
//
//  1. A cap per target host: at most TARGET_MAX_PER_HOUR page loads against
//     one site in any hour, counted across everyone.
//  2. A block list: site owners can ask us (see /terms and /contact) to stop
//     scanning their site. Blocking "example.com" also blocks its subdomains.
//     Entries live in the blocked_hosts table, plus BLOCKED_HOSTS (comma-
//     separated) in the environment for quick additions without a database edit.

import { TARGET_MAX_PER_HOUR } from "@/lib/retention";
import { statements } from "./db";

export { TARGET_MAX_PER_HOUR };

export const TARGET_WINDOW_MS = 60 * 60 * 1000;

const sql = statements((db) => ({
  prune: db.prepare(`DELETE FROM target_hits WHERE at <= ?`),
  recent: db.prepare(`SELECT COUNT(*) AS n, MIN(at) AS oldest FROM target_hits WHERE host = ? AND at > ?`),
  add: db.prepare(`INSERT INTO target_hits (host, at) VALUES (?, ?)`),
  blocked: db.prepare(`SELECT host FROM blocked_hosts`),
  block: db.prepare(`INSERT OR REPLACE INTO blocked_hosts (host, added_at, note) VALUES (?, ?, ?)`),
  unblock: db.prepare(`DELETE FROM blocked_hosts WHERE host = ?`),
}));

/** "WWW.Example.com." -> "example.com": the same site, however it's typed. */
export function siteHost(hostname: string): string {
  return hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
}

/** True if `hostname` is a blocked host or a subdomain of one. */
export function isBlockedHost(hostname: string, env: Record<string, string | undefined> = process.env): boolean {
  const host = siteHost(hostname);
  const fromEnv = (env.BLOCKED_HOSTS ?? "").split(",").map((h) => siteHost(h.trim())).filter(Boolean);
  const fromDb = (sql().blocked.all() as { host: string }[]).map((r) => siteHost(r.host));
  return [...fromEnv, ...fromDb].some((b) => host === b || host.endsWith(`.${b}`));
}

export function blockHost(hostname: string, note = "", now = Date.now()) {
  sql().block.run(siteHost(hostname), now, note);
}

export function unblockHost(hostname: string) {
  sql().unblock.run(siteHost(hostname));
}

/**
 * Returns 0 if `cost` more page loads against this site are allowed (and records
 * them), else seconds until there is room again.
 */
export function targetLimit(hostname: string, now = Date.now(), cost = 1): number {
  const host = siteHost(hostname);
  const since = now - TARGET_WINDOW_MS;
  sql().prune.run(since);
  const { n, oldest } = sql().recent.get(host, since) as { n: number; oldest: number | null };
  if (Number(n) + cost > TARGET_MAX_PER_HOUR) {
    return Math.max(1, Math.ceil((Number(oldest ?? now) + TARGET_WINDOW_MS - now) / 1000));
  }
  for (let i = 0; i < cost; i++) sql().add.run(host, now);
  return 0;
}
