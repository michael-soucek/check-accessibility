// Checking a tab, from the side panel:
//   1. inject axe-core into the page (as a file, so the page's own security
//      rules can't block it, and it can't clash with the page's scripts),
//   2. run it there with the rules for the chosen WCAG target,
//   3. turn the raw results into a report with the website's own builder.

import { buildFindings, ruleIdsFor } from "@/lib/axeReport";
import type { ScanOptions, ScanReport } from "@/lib/runScan";
import { highlightOnPage, scanPage } from "./inPage";

/** A problem we can explain to the person in plain words. */
export class CheckError extends Error {
  constructor(
    public kind: "needs-click" | "restricted" | "failed",
    message: string,
  ) {
    super(message);
  }
}

function explain(e: unknown): CheckError {
  const msg = String((e as Error)?.message ?? e);
  if (/chrome:\/\/|chrome-extension:\/\/|edge:\/\/|about:|extensions gallery|webstore|cannot be scripted/i.test(msg)) {
    return new CheckError(
      "restricted",
      "Chrome doesn't let extensions read its own pages (like settings, new tabs or the Web Store). Open a website and try again.",
    );
  }
  if (/permission|Cannot access contents|must request permission/i.test(msg)) {
    return new CheckError(
      "needs-click",
      "Chrome only lets us read a page right after you click the Check Accessibility icon (or press Alt+Shift+A) on it. Click the icon to check this page.",
    );
  }
  if (/No tab with id|Frame with ID 0 was removed|tab was closed/i.test(msg)) {
    return new CheckError("failed", "That tab was closed or changed while we were checking it.");
  }
  return new CheckError("failed", `The check couldn't finish on this page: ${msg}`);
}

export async function checkTab(tabId: number, options: ScanOptions): Promise<ScanReport> {
  let page;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["axe.min.js"] });
    const [res] = await chrome.scripting.executeScript({ target: { tabId }, func: scanPage, args: [ruleIdsFor(options)] });
    page = res?.result;
  } catch (e) {
    throw explain(e);
  }
  if (!page) throw new CheckError("failed", "The page didn't return a result. Reload it and try again.");

  const findings = buildFindings(page.run, options, page.ruleImpact, (_rule, _i, _node, selector) => ({
    location: page.locations[selector] ?? null,
    screenshot: null,
  }));

  const warnings: string[] = [];
  if (page.frames > 0) {
    warnings.push(
      `This page has ${page.frames} embedded frame${page.frames === 1 ? "" : "s"} (iframes), such as videos, maps or payment forms. We didn't look inside ${page.frames === 1 ? "it" : "them"}; check embedded content separately.`,
    );
  }

  return {
    url: page.url,
    finalUrl: page.url,
    pageTitle: page.title,
    scannedAt: new Date().toISOString(),
    axeVersion: page.axeVersion,
    warnings,
    pageScreenshot: "",
    ...findings,
  };
}

export type HighlightResult = "shown" | "hidden" | "missing";

export async function highlight(tabId: number, selector: string, label: string): Promise<HighlightResult> {
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId }, func: highlightOnPage, args: [selector, label] });
    return (res?.result as HighlightResult) ?? "missing";
  } catch (e) {
    throw explain(e);
  }
}
