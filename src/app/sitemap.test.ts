import { describe, expect, it } from "vitest";
import sitemap from "./sitemap";
import { SITE_INFO_PAGES, SITE_URL } from "@/lib/site";

describe("sitemap", () => {
  const urls = sitemap().map((e) => e.url);

  it("lists the tools, the indexes and the pages about the site", () => {
    for (const path of ["/", "/pdf", "/contrast-checker", "/rules", "/wcag", "/methodology", "/about", "/privacy", "/contact", "/terms"])
      expect(urls).toContain(`${SITE_URL}${path}`);
    expect(SITE_INFO_PAGES.map((p) => p.path)).toEqual(["/about", "/privacy", "/terms", "/contact"]);
  });

  it("leaves out sign-in, accounts and people's results", () => {
    for (const u of urls) expect(u).not.toMatch(/\/(signin|account|scans|sites|api)(\/|$)/);
  });

  it("has no duplicates", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});
