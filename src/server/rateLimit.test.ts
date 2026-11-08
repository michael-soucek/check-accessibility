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
  it("tracks each IP separately", () => {
    expect(rateLimit("198.51.100.1", 5)).toBe(0);
    expect(rateLimit("198.51.100.2", 5)).toBe(0);
  });
  it("reads the first x-forwarded-for address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });
});
