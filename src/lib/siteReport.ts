// Step 7a: one report for a whole site, built from the page reports.
//
// The key idea for the person fixing things: a problem that appears on
// EVERY page is almost always in a shared part (header, footer, menu,
// template). Fix it once and it's gone everywhere. So problems are ranked by
// how many pages they affect, weighted by severity, and those on every page
// are called out.
//
// Pure function (no files, no database): unit-tested.

import type { ScanReport } from "./runScan";
import { asImpact, IMPACT_WEIGHT, type Impact } from "./score";

export type SitePage = {
  scanId: string;
  url: string;
  status: "queued" | "running" | "done" | "error";
  error: string | null;
  report: ScanReport | null; // only when done
};

export type SiteIssue = {
  ruleId: string;
  title: string;
  impact: Impact;
  bestPractice: boolean;
  criteria: { num: string; name: string; level: string; understandingUrl: string }[];
  pages: { scanId: string; url: string; title: string; elements: number; anchor: number }[];
  elements: number; // across all pages
  everywhere: boolean; // on every page that was scanned (and more than one)
};

export type SiteSummary = {
  scanned: number; // pages scanned successfully
  failedToScan: number;
  pending: number;
  pagesFailing: number; // pages with at least one failing WCAG criterion
  averageScore: number | null;
  lowestScore: number | null;
  issues: SiteIssue[]; // WCAG problems first, then best practice; worst first
  verdict: string;
};

export function summarizeSite(pages: SitePage[], target: string): SiteSummary {
  const done = pages.filter((p): p is SitePage & { report: ScanReport } => p.status === "done" && !!p.report);
  const failedToScan = pages.filter((p) => p.status === "error").length;
  const pending = pages.length - done.length - failedToScan;

  const byRule = new Map<string, SiteIssue>();
  for (const p of done) {
    // The page report numbers its WCAG problems 1, 2, 3… (anchors #issue-n) in this same order.
    const wcag = p.report.issues.filter((i) => !i.bestPractice);
    const ordered = [...wcag, ...p.report.issues.filter((i) => i.bestPractice)];
    ordered.forEach((iss, idx) => {
      let s = byRule.get(iss.ruleId);
      if (!s) {
        s = {
          ruleId: iss.ruleId,
          title: iss.title,
          impact: asImpact(iss.impact),
          bestPractice: iss.bestPractice,
          criteria: iss.criteria,
          pages: [],
          elements: 0,
          everywhere: false,
        };
        byRule.set(iss.ruleId, s);
      }
      s.pages.push({ scanId: p.scanId, url: p.report.finalUrl, title: p.report.pageTitle, elements: iss.instances.length, anchor: idx + 1 });
      s.elements += iss.instances.length;
    });
  }
  const issues = [...byRule.values()];
  for (const s of issues) s.everywhere = done.length > 1 && s.pages.length === done.length;
  issues.sort(
    (a, b) =>
      Number(a.bestPractice) - Number(b.bestPractice) ||
      IMPACT_WEIGHT[b.impact] * b.pages.length - IMPACT_WEIGHT[a.impact] * a.pages.length ||
      b.elements - a.elements,
  );

  const scores = done.map((p) => p.report.score?.value).filter((v): v is number => typeof v === "number");
  const pagesFailing = done.filter((p) => p.report.criteria.some((c) => c.status === "fail")).length;

  let verdict: string;
  if (done.length === 0) {
    verdict = pending ? "The scan is still running." : "None of the pages could be scanned.";
  } else if (pagesFailing > 0) {
    verdict = `Does not conform to ${target}: ${pagesFailing} of ${done.length} pages checked have automated failures. A site conforms only if every page does.`;
  } else {
    verdict = `No automated failures on the ${done.length} pages checked, but conformance is not confirmed: automated tests can’t prove a pass, and other pages weren’t checked. Use each page’s manual checklist.`;
  }

  return {
    scanned: done.length,
    failedToScan,
    pending,
    pagesFailing,
    averageScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    lowestScore: scores.length ? Math.min(...scores) : null,
    issues,
    verdict,
  };
}
