import { describe, expect, it } from "vitest";
import { assertPublicHost, isBlockedIp, normalizeUrl, UnsafeUrlError } from "./safeUrl";

describe("normalizeUrl", () => {
  it("adds https:// when missing and drops #fragments", () => {
    expect(normalizeUrl("example.com/page#top").href).toBe("https://example.com/page");
  });
  it.each([
    ["file:///etc/passwd", /http/],
    ["javascript:alert(1)", /http/],
    ["ftp://example.com", /http/],
    ["https://user:pass@example.com", /username or password/],
    ["https://example.com:8080", /ports/],
    ["http://localhost", /Local/],
    ["localhost:3000", /Local/],
    ["mailto:me@example.com", /http/],
    ["http://printer.local", /Local/],
    ["http://intranet", /public website/],
    ["", /Enter/],
  ])("rejects %s", (input, msg) => {
    expect(() => normalizeUrl(input)).toThrow(msg);
  });
});

describe("isBlockedIp", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254", // cloud metadata service
    "100.64.0.1",
    "0.0.0.0",
    "255.255.255.255",
    "::1",
    "::",
    "fe80::1",
    "fd00::1",
    "::ffff:127.0.0.1", // IPv4-mapped loopback
    "::ffff:169.254.169.254",
    "64:ff9b::10.0.0.1", // NAT64 to a private address
    "[::1]",
  ])("blocks %s", (ip) => expect(isBlockedIp(ip)).toBe(true));

  it.each(["93.184.215.14", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"])(
    "allows public %s",
    (ip) => expect(isBlockedIp(ip)).toBe(false),
  );

  it("refuses things that aren't IPs", () => expect(isBlockedIp("example.com")).toBe(true));
});

describe("assertPublicHost", () => {
  it("rejects an IP literal on a private range without a DNS lookup", async () => {
    await expect(assertPublicHost("10.0.0.5")).rejects.toBeInstanceOf(UnsafeUrlError);
    await expect(assertPublicHost("[::1]")).rejects.toBeInstanceOf(UnsafeUrlError);
  });
  it("accepts a public IP literal", async () => {
    await expect(assertPublicHost("8.8.8.8")).resolves.toBeUndefined();
  });
});
