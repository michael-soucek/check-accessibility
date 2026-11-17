import { describe, expect, it } from "vitest";
import { blockHost, isBlockedHost, siteHost, targetLimit, TARGET_MAX_PER_HOUR, unblockHost } from "./targetLimit";

describe("siteHost", () => {
  it("treats www, case and a trailing dot as the same site", () => {
    expect(siteHost("WWW.Example.COM.")).toBe("example.com");
  });
});

describe("targetLimit", () => {
  it("caps page loads per site per hour across all visitors", () => {
    const t0 = 50_000_000;
    expect(targetLimit("cap-test.example", t0, TARGET_MAX_PER_HOUR - 1)).toBe(0);
    expect(targetLimit("www.cap-test.example", t0 + 1, 1)).toBe(0); // same site via www
    const wait = targetLimit("cap-test.example", t0 + 2, 1);
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(3600);
    // Another site is unaffected.
    expect(targetLimit("other-site.example", t0 + 3, 10)).toBe(0);
    // After an hour the old hits expire.
    expect(targetLimit("cap-test.example", t0 + 60 * 60 * 1000 + 1, 1)).toBe(0);
  });
  it("refuses a site scan that would cross the cap, without recording it", () => {
    const t0 = 90_000_000;
    expect(targetLimit("site-scan.example", t0, TARGET_MAX_PER_HOUR - 5)).toBe(0);
    expect(targetLimit("site-scan.example", t0 + 1, 10)).toBeGreaterThan(0);
    expect(targetLimit("site-scan.example", t0 + 2, 5)).toBe(0);
  });
});

describe("isBlockedHost", () => {
  it("blocks a listed host and its subdomains, not look-alikes", () => {
    blockHost("blocked-owner.example", "owner asked");
    expect(isBlockedHost("blocked-owner.example", {})).toBe(true);
    expect(isBlockedHost("shop.blocked-owner.example", {})).toBe(true);
    expect(isBlockedHost("www.blocked-owner.example", {})).toBe(true);
    expect(isBlockedHost("notblocked-owner.example", {})).toBe(false);
    unblockHost("blocked-owner.example");
    expect(isBlockedHost("blocked-owner.example", {})).toBe(false);
  });
  it("reads extra hosts from BLOCKED_HOSTS", () => {
    expect(isBlockedHost("a.env-blocked.example", { BLOCKED_HOSTS: "x.example, env-blocked.example" })).toBe(true);
    expect(isBlockedHost("env-blocked.example.net", { BLOCKED_HOSTS: "env-blocked.example" })).toBe(false);
  });
});
