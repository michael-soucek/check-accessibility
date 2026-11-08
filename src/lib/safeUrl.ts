// SSRF protection (Server-Side Request Forgery).
//
// We load any URL a stranger types in. Without checks, someone could ask us
// to "scan" http://169.254.169.254/ (the cloud metadata service that hands out
// server credentials), http://localhost:5432, or a machine on our private
// network, and our server would fetch it for them from the inside.
//
// Defence: only allow http/https on standard ports, resolve the hostname to
// its IP addresses, and refuse if ANY of them is private, loopback,
// link-local, or otherwise not on the public internet. runScan applies the
// same check to every request the page makes (images, scripts, redirects).

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export class UnsafeUrlError extends Error {}

/** Accepts "example.com" or "https://example.com/page" and returns a clean URL. */
export function normalizeUrl(input: string): URL {
  const raw = input.trim();
  if (!raw) throw new UnsafeUrlError("Enter a web address.");
  // "example.com" and "localhost:3000" have no scheme; "https://…" and
  // "javascript:…" do. Only treat it as a scheme if it's "x://" or a known one,
  // otherwise "localhost:3000" would be read as scheme "localhost:".
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) || /^(javascript|data|file|mailto|vbscript|blob|about):/i.test(raw);
  const withScheme = hasScheme ? raw : `https://${raw}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new UnsafeUrlError("That doesn't look like a web address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw new UnsafeUrlError("Only http:// and https:// addresses can be scanned.");
  if (url.username || url.password)
    throw new UnsafeUrlError("Addresses containing a username or password can't be scanned.");
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal"))
    throw new UnsafeUrlError("Local and internal addresses can't be scanned.");
  if (url.port && url.port !== "80" && url.port !== "443")
    throw new UnsafeUrlError("Only standard web ports (80 and 443) can be scanned.");
  if (!isIP(stripBrackets(host)) && !host.includes("."))
    throw new UnsafeUrlError("That doesn't look like a public website address.");

  url.hash = "";
  return url;
}

const stripBrackets = (h: string) => h.replace(/^\[|\]$/g, "");

// ---- IP address checks -----------------------------------------------------

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((n, part) => (n << 8) + Number(part), 0) >>> 0;
}

// [network, prefix length] for every IPv4 range that is NOT the public internet.
const BLOCKED_V4: [string, number][] = [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback (the server itself)
  ["169.254.0.0", 16], // link-local, incl. cloud metadata 169.254.169.254
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.88.99.0", 24], // deprecated 6to4 relay
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved, incl. broadcast 255.255.255.255
];

function isBlockedV4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return BLOCKED_V4.some(([net, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (ipv4ToInt(net) & mask);
  });
}

// Expand an IPv6 address to 8 groups of 16 bits.
function ipv6Groups(ip: string): number[] {
  let addr = ip.toLowerCase();
  // A trailing embedded IPv4 (e.g. ::ffff:10.0.0.1) becomes two hex groups.
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(addr);
  if (v4) {
    const n = ipv4ToInt(v4[1]);
    addr = addr.slice(0, -v4[1].length) + `${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`;
  }
  const [head, tail] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined && tail ? tail.split(":") : [];
  const missing = 8 - h.length - t.length;
  const groups = addr.includes("::") ? [...h, ...Array(missing).fill("0"), ...t] : h;
  return groups.map((g) => parseInt(g, 16));
}

function isBlockedV6(ip: string): boolean {
  const g = ipv6Groups(ip);
  const allZero = (from: number, to: number) => g.slice(from, to).every((x) => x === 0);
  if (allZero(0, 8)) return true; // :: unspecified
  if (allZero(0, 7) && g[7] === 1) return true; // ::1 loopback
  // IPv4-mapped (::ffff:a.b.c.d) and NAT64 (64:ff9b::a.b.c.d): check the IPv4 inside.
  const embedded = `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
  if (allZero(0, 5) && g[5] === 0xffff) return isBlockedV4(embedded);
  if (g[0] === 0x64 && g[1] === 0xff9b && allZero(2, 6)) return isBlockedV4(embedded);
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local (private)
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8 multicast
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // 2001:db8::/32 documentation
  return false;
}

/** True if the address is anywhere other than the public internet. */
export function isBlockedIp(ip: string): boolean {
  const clean = stripBrackets(ip);
  const kind = isIP(clean);
  if (kind === 4) return isBlockedV4(clean);
  if (kind === 6) return isBlockedV6(clean);
  return true; // not an IP at all: refuse
}

/**
 * Resolve a hostname and refuse if any address it points to is not public.
 * (A hostname can have several addresses; an attacker controls their own DNS,
 * so we check them all.)
 */
export async function assertPublicHost(hostname: string): Promise<void> {
  const host = stripBrackets(hostname);
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true, verbatim: true }).catch(() => {
        throw new UnsafeUrlError(`We couldn't find a website at ${hostname}. Check the address.`);
      })).map((a) => a.address);
  if (addresses.length === 0 || addresses.some(isBlockedIp))
    throw new UnsafeUrlError("That address points to a private or internal network, so it can't be scanned.");
}
