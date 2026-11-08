// The scan engine. Loads a page, runs axe-core, and turns axe's raw output
// into "issues" a person can act on: WHERE each problem is, WHY it failed,
// and HOW to fix it.

import { chromium, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import type { NodeResult, Result } from "axe-core";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fixFor, type FixGuide } from "./fixes.js";
import { contrastRatio, parseHex, suggestForeground } from "./contrast.js";
import {
  criteriaInScope,
  criterion,
  rulesForScope,
  tagToCriterion,
  WCAG_SOURCE,
  type Level,
  type Version,
} from "./wcag.js";
import {
  criteriaResults,
  levelSummaries,
  verdict,
  type CriterionResult,
  type LevelSummary,
  type RuleOutcome,
} from "./conformance.js";

export type ScanOptions = {
  version: Version; // which WCAG version to test against
  level: Level; // conformance target; includes all lower levels
  bestPractice: boolean; // also run axe's best-practice rules (not WCAG requirements)
};
export const DEFAULT_OPTIONS: ScanOptions = { version: "2.2", level: "AA", bestPractice: false };

const IMPACT_ORDER = ["critical", "serious", "moderate", "minor"];
const VIEWPORT = { width: 1280, height: 800 };
const SHOTS_PER_RULE = 5; // screenshot the first few examples of each problem
const MAX_SHOTS = 60; // and never more than this per scan, to keep it fast

// ---- The shapes we hand to the report -------------------------------------

export type Location = {
  region: string; // e.g. "navigation", "main content", "footer"
  nearestHeading: string | null; // the closest heading above the element
  text: string | null; // visible text / alt / label of the element itself
};

export type ContrastDetail = {
  foreground: string;
  background: string;
  ratio: number;
  required: number;
  suggestion: string | null; // closest passing text colour
  suggestionRatio: number | null;
};

export type Reasons = {
  problems: string[]; // each one must be fixed
  anyOf: string[]; // doing any ONE of these fixes the element
};

export type Instance = {
  selector: string; // CSS selector that finds this exact element
  html: string; // the element's HTML, as axe saw it
  reasons: Reasons; // axe's specific explanation for THIS element
  location: Location | null;
  screenshot: string | null; // file name of the highlighted crop
  contrast: ContrastDetail | null;
};

export type IssueCriterion = { num: string; name: string; level: Level; understandingUrl: string };

export type Issue = {
  ruleId: string;
  title: string;
  impact: string;
  criteria: IssueCriterion[]; // the in-scope WCAG success criteria this rule tests
  bestPractice: boolean; // true = not a WCAG requirement; never affects conformance
  helpUrl: string;
  guide: FixGuide | undefined;
  instances: Instance[];
};

export type ScanReport = {
  url: string;
  finalUrl: string; // after redirects
  pageTitle: string;
  scannedAt: string;
  axeVersion: string;
  target: ScanOptions;
  wcagSource: { url: string; fetched: string };
  verdict: string; // one-sentence result for the target
  levels: LevelSummary[]; // counts per level (A, AA, AAA up to the target)
  criteria: CriterionResult[]; // EVERY success criterion in scope, with a status
  issues: Issue[];
  needsReview: { ruleId: string; title: string; count: number; helpUrl: string; criteria: string[] }[];
  rulesRun: number;
  pageScreenshot: string;
};

// ---- Helpers ---------------------------------------------------------------

// The WCAG criteria a rule tests, limited to the ones in the chosen target.
// e.g. meta-refresh tests 2.2.1 (A), 2.2.4 (AAA) and 3.2.5 (AAA); at an AA
// target only 2.2.1 counts.
function inScopeCriteria(tags: string[], scope: Set<string>): IssueCriterion[] {
  return tags
    .map(tagToCriterion)
    .filter((n): n is string => n !== null && scope.has(n))
    .map((n) => {
      const c = criterion(n)!;
      return { num: c.num, name: c.name, level: c.level, understandingUrl: c.understandingUrl };
    });
}

// axe explains each failure with three lists of checks:
//   all  - every one of these must pass  (each failure is a problem)
//   none - none of these may be true     (each match is a problem)
//   any  - at least ONE must pass        (all of them failed)
// We turn that into: "problems" (must fix each) and "anyOf" (any one fixes it).
function reasonsFrom(node: NodeResult): Reasons {
  const problems = [...node.all, ...node.none].map((c) => c.message);
  const anyOf = node.any.map((c) => c.message);
  // A single "any" check is just another problem.
  if (anyOf.length === 1) return { problems: [...problems, anyOf[0]], anyOf: [] };
  return { problems, anyOf };
}

function contrastFrom(node: NodeResult): ContrastDetail | null {
  // Both "color-contrast" (AA, 1.4.3) and "color-contrast-enhanced" (AAA, 1.4.6).
  const check = node.any.find((c) => c.id.startsWith("color-contrast"));
  const d = check?.data;
  if (!d?.fgColor || !d?.bgColor) return null; // e.g. background is an image: axe can't measure
  const required = parseFloat(String(d.expectedContrastRatio)); // "4.5:1" -> 4.5
  let suggestion: string | null = null;
  try {
    suggestion = suggestForeground(d.fgColor, d.bgColor, required);
  } catch {
    // colour wasn't plain hex; skip the suggestion
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  const bg = parseHex(d.bgColor);
  return {
    foreground: d.fgColor,
    background: d.bgColor,
    ratio: round(contrastRatio(parseHex(d.fgColor), bg)),
    required,
    suggestion,
    suggestionRatio: suggestion ? round(contrastRatio(parseHex(suggestion), bg)) : null,
  };
}

// Runs INSIDE the browser: describe where an element sits on the page.
async function locate(page: Page, selector: string): Promise<Location | null> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;

    const REGIONS: [string, string][] = [
      ["header, [role=banner]", "header"],
      ["nav, [role=navigation]", "navigation"],
      ["main, [role=main]", "main content"],
      ["footer, [role=contentinfo]", "footer"],
      ["aside, [role=complementary]", "sidebar"],
      ["form, [role=search]", "form"],
      ["dialog, [role=dialog]", "dialog"],
    ];
    let region = "page (outside any landmark region)";
    for (const [query, name] of REGIONS) {
      if (el.closest(query)) {
        region = name;
        break;
      }
    }

    // The last heading that comes before the element in the document.
    let nearestHeading: string | null = null;
    for (const h of Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6"))) {
      const before = h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
      if (before || h.contains(el)) nearestHeading = (h.textContent || "").trim().slice(0, 80);
      else break;
    }

    const own =
      (el as HTMLElement).innerText?.trim() ||
      el.getAttribute("alt") ||
      el.getAttribute("aria-label") ||
      el.getAttribute("title") ||
      el.getAttribute("src") ||
      el.getAttribute("href") ||
      "";
    return { region, nearestHeading: nearestHeading || null, text: own.slice(0, 80) || null };
  }, selector);
}

// Scroll the element into view, draw a red outline round it, crop a
// screenshot with some surrounding context, then remove the outline.
async function highlightShot(page: Page, selector: string, file: string): Promise<boolean> {
  const box = await page.evaluate((sel) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (!el) return null;
    el.scrollIntoView({ block: "center", inline: "center" });
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null; // hidden element: nothing to show
    el.dataset.a11yOutline = el.style.outline;
    el.dataset.a11yOffset = el.style.outlineOffset;
    el.style.outline = "4px solid #e00000";
    el.style.outlineOffset = "2px";
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  }, selector);
  if (!box) return false;

  const pad = 80; // px of surrounding page, so you can recognise where it is
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  const clip = {
    x,
    y,
    width: Math.min(VIEWPORT.width - x, box.width + pad * 2),
    height: Math.min(VIEWPORT.height - y, box.height + pad * 2),
  };
  try {
    if (clip.width > 0 && clip.height > 0) await page.screenshot({ path: file, clip });
  } finally {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) return;
      el.style.outline = el.dataset.a11yOutline ?? "";
      el.style.outlineOffset = el.dataset.a11yOffset ?? "";
      delete el.dataset.a11yOutline;
      delete el.dataset.a11yOffset;
    }, selector);
  }
  return clip.width > 0 && clip.height > 0;
}

// ---- The main function -----------------------------------------------------

export async function runScan(
  url: string,
  outDir: string,
  options: ScanOptions = DEFAULT_OPTIONS,
): Promise<ScanReport> {
  const shotsDir = path.join(outDir, "shots");
  await mkdir(shotsDir, { recursive: true });

  // Work out exactly which criteria and rules apply to this target.
  const scopeList = criteriaInScope(options.version, options.level);
  const scope = new Set(scopeList.map((c) => c.num));
  const rules = rulesForScope(options.version, options.level, options.bestPractice);

  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load", timeout: 30_000 });

    await page.screenshot({ path: path.join(outDir, "page.png") });
    // Run exactly the chosen rules (not axe's level tags; see wcag.ts).
    const results = await new AxeBuilder({ page }).withRules(rules.map((r) => r.ruleId)).analyze();

    // Sort worst first, then by how many elements are affected.
    const violations = [...results.violations].sort(
      (a, b) =>
        IMPACT_ORDER.indexOf(a.impact ?? "minor") - IMPACT_ORDER.indexOf(b.impact ?? "minor") ||
        b.nodes.length - a.nodes.length,
    );

    let shotsTaken = 0;
    const issues: Issue[] = [];
    for (const v of violations) {
      const instances: Instance[] = [];
      for (const [i, node] of v.nodes.entries()) {
        // A selector with more than one part means the element is inside an
        // iframe or shadow DOM; we can still report it but not locate/screenshot it.
        const simple = node.target.length === 1 && typeof node.target[0] === "string";
        const selector = node.target.map(String).join(" >>> ");

        let location: Location | null = null;
        let screenshot: string | null = null;
        if (simple) {
          location = await locate(page, selector).catch(() => null);
          if (i < SHOTS_PER_RULE && shotsTaken < MAX_SHOTS) {
            const name = `${v.id}-${i + 1}.png`;
            const ok = await highlightShot(page, selector, path.join(shotsDir, name)).catch(() => false);
            if (ok) {
              screenshot = `shots/${name}`;
              shotsTaken++;
            }
          }
        }

        instances.push({
          selector,
          html: node.html,
          reasons: reasonsFrom(node),
          location,
          screenshot,
          contrast: v.id.startsWith("color-contrast") ? contrastFrom(node) : null,
        });
      }

      const criteria = inScopeCriteria(v.tags, scope);
      issues.push({
        ruleId: v.id,
        title: v.help,
        impact: v.impact ?? "minor",
        criteria,
        bestPractice: criteria.length === 0,
        helpUrl: v.helpUrl,
        guide: fixFor(v.id),
        instances,
      });
    }

    // WCAG failures first; best-practice findings after them.
    issues.sort((a, b) => Number(a.bestPractice) - Number(b.bestPractice));

    // Per-criterion status: feed every rule's outcome into conformance.ts.
    const outcomes: { ruleId: string; outcome: RuleOutcome; criteria: string[] }[] = [];
    const add = (list: Result[], outcome: RuleOutcome) => {
      for (const r of list)
        outcomes.push({ ruleId: r.id, outcome, criteria: inScopeCriteria(r.tags, scope).map((c) => c.num) });
    };
    add(results.violations, "failed");
    add(results.incomplete, "review");
    add(results.passes, "passed");
    add(results.inapplicable, "inapplicable");
    const criteria = criteriaResults(scopeList, outcomes);

    return {
      url,
      finalUrl: page.url(),
      pageTitle: await page.title(),
      scannedAt: new Date().toISOString(),
      axeVersion: results.testEngine.version,
      target: options,
      wcagSource: WCAG_SOURCE,
      verdict: verdict(criteria, options.version, options.level),
      levels: levelSummaries(criteria, options.level),
      criteria,
      issues,
      needsReview: results.incomplete.map((r: Result) => ({
        ruleId: r.id,
        title: r.help,
        count: r.nodes.length,
        helpUrl: r.helpUrl,
        criteria: inScopeCriteria(r.tags, scope).map((c) => c.num),
      })),
      rulesRun: rules.length,
      pageScreenshot: "page.png",
    };
  } finally {
    await browser.close();
  }
}
