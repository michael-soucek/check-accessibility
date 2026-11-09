// Fetching small text files (robots.txt, sitemap.xml) from a site we're
// about to scan, with the same SSRF protection as the scanner:
//  - the address must pass normalizeUrl (http/https, standard ports…)
//  - every hostname must resolve only to public addresses, checked on EVERY
//    redirect (a public site could redirect us to 169.254.169.254)
//  - at most 3 redirects, 10 seconds, and a size cap, so a hostile server
//    can't make us download gigabytes
// On the live server, the kernel firewall (deploy/egress-firewall.sh) is a
// second, independent layer underneath this.

import { assertPublicHost, normalizeUrl } from "@/lib/safeUrl";

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;

/** The body as text, or null if anything about it is wrong. Never throws. */
export async function safeFetchText(address: string, maxBytes = 2_000_000): Promise<string | null> {
  try {
    let url = normalizeUrl(address);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublicHost(url.hostname);
      const res = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "User-Agent": "AccessibilityChecker/1.0 (site sample for an accessibility scan)" },
      });
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.get("location");
        await res.body?.cancel();
        if (!next) return null;
        url = normalizeUrl(new URL(next, url).href);
        continue;
      }
      if (!res.ok || !res.body) {
        await res.body?.cancel();
        return null;
      }
      // Read in chunks and stop at the cap, instead of trusting Content-Length.
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
      return new TextDecoder().decode(Buffer.concat(chunks));
    }
    return null; // too many redirects
  } catch {
    return null;
  }
}
