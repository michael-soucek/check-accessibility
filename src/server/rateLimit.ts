// Rate limiting: each visitor (by IP address) may start a limited number of
// scans in a time window. Scans are expensive (a whole browser each), and
// without a limit one script could keep our server busy for everyone.
//
// "Sliding window": we remember the time of each recent scan per IP and
// count how many fall inside the last WINDOW_MS.

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PER_WINDOW = 10;

const g = globalThis as unknown as { __hits?: Map<string, number[]> };
const hits = (g.__hits ??= new Map());

/** Returns 0 if allowed (and records the hit), else seconds until the next slot frees up. */
export function rateLimit(ip: string, now = Date.now()): number {
  const recent = (hits.get(ip) ?? []).filter((t: number) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return Math.ceil((recent[0] + WINDOW_MS - now) / 1000);
  }
  recent.push(now);
  hits.set(ip, recent);
  return 0;
}

/** The visitor's IP. Behind a host like Vercel or Fly, the real IP is the first in x-forwarded-for. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip") || "unknown";
}
