import { describe, expect, it } from "vitest";
import { CRITERION_PAGES, RULE_PAGES, coverageNumbers, criterionPage, rulePage, shorten } from "./content";
import { FIXES } from "./fixes";
import { criterionSlugFromUrl } from "./slugs";
import { contrastRatio, parseHex } from "./contrast";

describe("explainer page data", () => {
  it("has one rule page per fix guide, and every one is a rule the scanner runs", () => {
    expect(RULE_PAGES.map((r) => r.id).sort()).toEqual(Object.keys(FIXES).sort());
    for (const r of RULE_PAGES) expect(r.title).toBeTruthy();
  });

  it("has one page per WCAG criterion with a unique slug", () => {
    expect(CRITERION_PAGES).toHaveLength(87); // 86 in 2.2 + 4.1.1 Parsing (2.0/2.1 only)
    expect(new Set(CRITERION_PAGES.map((c) => c.slug)).size).toBe(87);
    expect(criterionPage("1-4-3-contrast-minimum")?.name).toBe("Contrast (Minimum)");
  });

  it("gives saved reports (which only have W3C's URL) the same slug", () => {
    for (const c of CRITERION_PAGES) expect(criterionSlugFromUrl(c.num, c.understandingUrl)).toBe(c.slug);
  });

  it("cross-links rules and criteria both ways", () => {
    const alt = rulePage("image-alt")!;
    expect(alt.criteria.map((c) => c.num)).toEqual(["1.1.1"]);
    expect(criterionPage(alt.criteria[0].slug)!.rules.some((r) => r.id === "image-alt" && r.hasPage)).toBe(true);
    expect(rulePage("empty-heading")!.bestPractice).toBe(true);
  });

  it("matches the coverage numbers in DECISIONS.md", () => {
    const n = coverageNumbers();
    expect([n.auto22, n.all22, n.autoAa22, n.aa22]).toEqual([26, 86, 21, 55]);
    expect(criterionPage("4-1-1-parsing")!.rules).toHaveLength(0);
  });

  it("shortens descriptions at a word boundary", () => {
    expect(shorten("short")).toBe("short");
    const s = shorten("word ".repeat(60));
    expect(s.length).toBeLessThanOrEqual(155);
    expect(s.endsWith("…")).toBe(true);
  });

  it("the contrast page's worked example is right", () => {
    const white = parseHex("#ffffff");
    expect(Math.floor(contrastRatio(parseHex("#777777"), white) * 100) / 100).toBe(4.47);
  });
});
