import { describe, expect, it } from "vitest";
import { clientIp, rateLimit } from "./rateLimit";

describe("rateLimit", () => {
  it("allows 10 scans per 10 minutes, then makes you wait", () => {
    const ip = "203.0.113.7";
    const t0 = 1_000_000;
    for (let i = 0; i < 10; i++) expect(rateLimit(ip, t0 + i)).toBe(0);
    const wait = rateLimit(ip, t0 + 60_000);
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(600);
    // After the window passes, the oldest slot frees up.
    expect(rateLimit(ip, t0 + 10 * 60_000 + 1)).toBe(0);
  });
  it("a site scan costs 5, so two fit in the window but not a third", () => {
    const ip = "203.0.113.50";
    expect(rateLimit(ip, 2_000_000, 5)).toBe(0);
    expect(rateLimit(ip, 2_000_001, 5)).toBe(0);
    expect(rateLimit(ip, 2_000_002, 5)).toBeGreaterThan(0);
    expect(rateLimit(ip, 2_000_003, 1)).toBeGreaterThan(0);
  });
  it("tracks each IP separately", () => {
    expect(rateLimit("198.51.100.1", 5)).toBe(0);
    expect(rateLimit("198.51.100.2", 5)).toBe(0);
  });
  it("uses the address our proxy added, not one the visitor typed", () => {
    // A visitor can send a fake "x-forwarded-for: 1.2.3.4"; Caddy appends the real one last.
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 198.51.100.9" }))).toBe("198.51.100.9");
    expect(clientIp(new Headers({ "x-forwarded-for": "198.51.100.9" }))).toBe("198.51.100.9");
  });
  it("survives restarts because hits are in the database", async () => {
    const { db } = await import("./db");
    const row = db().prepare("SELECT COUNT(*) AS n FROM rate_hits").get() as { n: number };
    expect(Number(row.n)).toBeGreaterThan(0);
  });
});
