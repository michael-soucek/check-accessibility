// Rate limiting: each visitor (by IP address) may start a limited number of
// scans in a time window. Scans are expensive (a whole browser each), and
// without a limit one script could keep our server busy for everyone.
//
// "Sliding window": we record the time of each scan request and count how
// many from this visitor fall inside the last WINDOW_MS.
//
// Stored in SQLite (not memory) so a restart doesn't reset everyone's limit.
// We store a hash of the IP, not the IP: we only need to tell visitors
// apart, not know who they are.

import { createHash } from "node:crypto";
import { RATE_WINDOW_MINUTES } from "@/lib/retention";
import { statements } from "./db";

const WINDOW_MS = RATE_WINDOW_MINUTES * 60 * 1000;
const MAX_PER_WINDOW = 10;

const sql = statements((db) => ({
  prune: db.prepare(`DELETE FROM rate_hits WHERE at <= ?`),
  recent: db.prepare(`SELECT COUNT(*) AS n, MIN(at) AS oldest FROM rate_hits WHERE ip_hash = ? AND at > ?`),
  add: db.prepare(`INSERT INTO rate_hits (ip_hash, at) VALUES (?, ?)`),
}));

const hashIp = (ip: string) => createHash("sha256").update(`a11y-rate:${ip}`).digest("hex").slice(0, 32);

/**
 * Returns 0 if allowed (and records the hit), else seconds until the next slot frees up.
 * `cost`: a site scan (up to 10 pages) costs more than one page.
 */
export function rateLimit(ip: string, now = Date.now(), cost = 1): number {
  const since = now - WINDOW_MS;
  sql().prune.run(since); // old hits are useless; keep the table tiny
  const key = hashIp(ip);
  const { n, oldest } = sql().recent.get(key, since) as { n: number; oldest: number | null };
  if (Number(n) + cost > MAX_PER_WINDOW) return Math.max(1, Math.ceil((Number(oldest) + WINDOW_MS - now) / 1000));
  for (let i = 0; i < cost; i++) sql().add.run(key, now);
  return 0;
}

/**
 * The visitor's IP. On our server, Caddy (the HTTPS front door) sets
 * x-forwarded-for. Its LAST entry is the one Caddy saw; earlier entries
 * could be typed by the visitor to dodge the limit, so we don't trust them.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return forwarded?.at(-1) || headers.get("x-real-ip") || "unknown";
}
