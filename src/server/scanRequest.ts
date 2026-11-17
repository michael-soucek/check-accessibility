// The checks every scan request goes through, page or site. Order matters:
// cheap validation first, then the rate limit, then the DNS lookup (slowest).

import { assertPublicHost, normalizeUrl, UnsafeUrlError } from "@/lib/safeUrl";
import { LEVELS, VERSIONS, type Level, type Version } from "@/lib/levels";
import type { ScanOptions } from "@/lib/runScan";
import { clientIp, rateLimit } from "./rateLimit";
import { isBlockedHost, targetLimit } from "./targetLimit";

const bad = (message: string, status = 400) => Response.json({ error: message }, { status });

/** A clean URL and options, or a Response explaining what's wrong. */
export async function checkScanRequest(request: Request, cost = 1): Promise<{ url: URL; options: ScanOptions } | Response> {
  let body: { url?: unknown; version?: unknown; level?: unknown; bestPractice?: unknown };
  try {
    body = await request.json();
  } catch {
    return bad("The request wasn't valid JSON.");
  }

  // 1. Validate input. Never trust what the browser sends.
  const version = (VERSIONS as string[]).includes(String(body.version)) ? (body.version as Version) : null;
  const level = (LEVELS as string[]).includes(String(body.level)) ? (body.level as Level) : null;
  if (!version || !level) return bad("Choose a WCAG version and level.");
  if (typeof body.url !== "string" || body.url.length > 2000) return bad("Enter a web address.");

  let url: URL;
  try {
    url = normalizeUrl(body.url);
  } catch (e) {
    return bad(e instanceof UnsafeUrlError ? e.message : "That doesn't look like a web address.");
  }

  // 2. Sites whose owners asked not to be scanned.
  if (isBlockedHost(url.hostname)) {
    return bad(
      `The owner of ${url.hostname} has asked us not to scan it, so this checker can't scan that site.`,
      403,
    );
  }

  // 3. Rate limit per visitor.
  const wait = rateLimit(clientIp(request.headers), Date.now(), cost);
  if (wait > 0) {
    return Response.json(
      { error: `You've run a lot of scans in a short time. Please try again in ${Math.ceil(wait / 60)} minute(s).` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  // 4. Cap per target site, across all visitors, so the scanner can't be used
  // to hammer one site.
  const siteWait = targetLimit(url.hostname, Date.now(), cost);
  if (siteWait > 0) {
    return Response.json(
      {
        error: `${url.hostname} has been scanned a lot in the last hour, so we're pausing scans of it to be fair to that site. Please try again in ${Math.ceil(siteWait / 60)} minute(s).`,
      },
      { status: 429, headers: { "Retry-After": String(siteWait) } },
    );
  }

  // 5. SSRF check: the hostname must resolve only to public addresses.
  try {
    await assertPublicHost(url.hostname);
  } catch (e) {
    return bad(e instanceof UnsafeUrlError ? e.message : "We couldn't check that address.");
  }

  return { url, options: { version, level, bestPractice: body.bestPractice === true } };
}
