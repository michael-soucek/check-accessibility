// The browser extension and the website must give a page the SAME result.
// Here we check one page both ways:
//   1. runScan(), the website's scanner (Playwright + @axe-core/playwright)
//   2. axe-core run straight in the page + buildFindings(), what the extension does
// and compare the verdict, score and problems.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createRequire } from "node:module";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildFindings, ruleIdsFor, selectorOf, type AxeRun } from "./axeReport";
import { runScan, type ScanOptions } from "./runScan";

const FIXTURE = pathToFileURL(path.resolve("test/fixtures/bad-page.html")).href;
const OPTIONS: ScanOptions = { version: "2.2", level: "AA", bestPractice: true };
const AXE_SOURCE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

let browser: Browser;
let outDir: string;
beforeAll(async () => {
  browser = await chromium.launch();
  outDir = await mkdtemp(path.join(tmpdir(), "axe-report-"));
});
afterAll(async () => {
  await browser?.close();
  if (outDir) await rm(outDir, { recursive: true, force: true });
});

// What the extension does: put axe in the page, run the chosen rules, read every rule's severity.
async function extensionStyleRun() {
  const page = await browser.newPage();
  await page.goto(FIXTURE);
  await page.addScriptTag({ path: AXE_SOURCE });
  const out = await page.evaluate(async (rules) => {
    const axe = (window as unknown as { axe: any }).axe;
    const r = await axe.run(document, { runOnly: { type: "rule", values: rules } });
    const impact = Object.fromEntries(axe._audit.rules.map((x: { id: string; impact?: string }) => [x.id, x.impact]));
    return { run: { violations: r.violations, incomplete: r.incomplete, passes: r.passes, inapplicable: r.inapplicable }, impact };
  }, ruleIdsFor(OPTIONS));
  await page.close();
  return buildFindings(out.run as AxeRun, OPTIONS, out.impact);
}

describe("buildFindings", () => {
  it("gives the same result as the website scanner", { timeout: 60_000 }, async () => {
    const server = await runScan(FIXTURE, outDir, OPTIONS, { allowLocalFiles: true });
    const ext = await extensionStyleRun();

    expect(ext.verdict).toBe(server.verdict);
    expect(ext.score.value).toBe(server.score.value);
    expect(ext.issues.map((i) => i.ruleId)).toEqual(server.issues.map((i) => i.ruleId));
    expect(ext.criteria.map((c) => `${c.num}:${c.status}`)).toEqual(server.criteria.map((c) => `${c.num}:${c.status}`));
    expect(ext.rulesRun).toBe(server.rulesRun);
  });

  it("finds the problems planted in the test page", { timeout: 60_000 }, async () => {
    const ext = await extensionStyleRun();
    const ids = ext.issues.map((i) => i.ruleId);
    for (const id of ["image-alt", "color-contrast", "label", "button-name", "link-name", "heading-order"]) {
      expect(ids).toContain(id);
    }
    // The low-contrast text gets a measured ratio and a passing colour to use instead.
    const contrast = ext.issues.find((i) => i.ruleId === "color-contrast")!.instances[0].contrast!;
    expect(contrast.ratio).toBeLessThan(4.5);
    expect(contrast.suggestionRatio).toBeGreaterThanOrEqual(4.5);
    // The field inside shadow DOM can be found again: host, then the element inside it.
    const shadow = ext.issues.find((i) => i.ruleId === "label")!.instances.find((x) => x.selector.includes(">>>"));
    expect(shadow?.selector).toBe('#host >>> input[type="email"]');
  });

  it("flattens shadow DOM selectors", () => {
    expect(selectorOf(["main > img"])).toBe("main > img");
    expect(selectorOf([["#host", "input"]] as never)).toBe("#host >>> input");
  });
});
