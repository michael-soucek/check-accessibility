import { describe, expect, it } from "vitest";
import { summarizeSite, type SitePage } from "./siteReport";
import type { ScanReport } from "./runScan";

// A minimal fake page report: just the fields the site summary reads.
function page(id: string, path: string, score: number, issues: [string, string, number, boolean?][]): SitePage {
  const report = {
    finalUrl: `https://a.com${path}`,
    pageTitle: "Acme",
    score: { value: score },
    criteria: [{ status: issues.some((i) => !i[3]) ? "fail" : "passed-automated" }],
    issues: issues.map(([ruleId, impact, n, bp]) => ({
      ruleId,
      title: ruleId,
      impact,
      bestPractice: !!bp,
      criteria: [],
      instances: Array(n).fill({}),
    })),
  } as unknown as ScanReport;
  return { scanId: id, url: report.finalUrl, status: "done", error: null, report };
}

describe("site summary", () => {
  const pages: SitePage[] = [
    page("1", "/", 60, [["color-contrast", "serious", 4], ["image-alt", "critical", 1], ["region", "moderate", 2, true]]),
    page("2", "/blog/x", 80, [["color-contrast", "serious", 2]]),
    page("3", "/contact", 100, [["color-contrast", "serious", 1]]),
    { scanId: "4", url: "https://a.com/broken", status: "error", error: "404", report: null },
  ];
  const s = summarizeSite(pages, "WCAG 2.2 Level AA");

  it("ranks by severity × pages affected, best practice last", () => {
    expect(s.issues.map((i) => i.ruleId)).toEqual(["color-contrast", "image-alt", "region"]);
  });

  it("flags problems on every page (likely in the shared template)", () => {
    const cc = s.issues[0];
    expect(cc.everywhere).toBe(true);
    expect(cc.elements).toBe(7);
    expect(s.issues[1].everywhere).toBe(false);
  });

  it("links to the right problem number on each page report", () => {
    // On page 1, WCAG issues are numbered first: color-contrast #1, image-alt #2; best practice after: region #3.
    expect(s.issues.find((i) => i.ruleId === "region")!.pages[0].anchor).toBe(3);
  });

  it("counts pages, scores and the verdict", () => {
    expect(s.scanned).toBe(3);
    expect(s.failedToScan).toBe(1);
    expect(s.averageScore).toBe(80);
    expect(s.lowestScore).toBe(60);
    expect(s.pagesFailing).toBe(3);
    expect(s.verdict).toMatch(/^Does not conform/);
  });
});
