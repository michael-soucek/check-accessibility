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

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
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

export type Issue = {
  ruleId: string;
  title: string;
  impact: string;
  wcag: string[]; // success criteria, e.g. ["1.4.3"]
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
  issues: Issue[];
  needsReview: { ruleId: string; title: string; count: number; helpUrl: string }[];
  passedRules: number;
  pageScreenshot: string;
};

// ---- Helpers ---------------------------------------------------------------

// "wcag143" -> "1.4.3", "wcag1410" -> "1.4.10"
function wcagCriteria(tags: string[]): string[] {
  return tags
    .filter((t) => /^wcag\d{3,5}$/.test(t))
    .map((t) => {
      const d = t.slice(4);
      return `${d[0]}.${d[1]}.${d.slice(2)}`;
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
  const check = node.any.find((c) => c.id === "color-contrast");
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

export async function runScan(url: string, outDir: string): Promise<ScanReport> {
  const shotsDir = path.join(outDir, "shots");
  await mkdir(shotsDir, { recursive: true });

  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "load", timeout: 30_000 });

    await page.screenshot({ path: path.join(outDir, "page.png") });
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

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
          contrast: v.id === "color-contrast" ? contrastFrom(node) : null,
        });
      }

      issues.push({
        ruleId: v.id,
        title: v.help,
        impact: v.impact ?? "minor",
        wcag: wcagCriteria(v.tags),
        helpUrl: v.helpUrl,
        guide: fixFor(v.id),
        instances,
      });
    }

    return {
      url,
      finalUrl: page.url(),
      pageTitle: await page.title(),
      scannedAt: new Date().toISOString(),
      axeVersion: results.testEngine.version,
      issues,
      needsReview: results.incomplete.map((r: Result) => ({
        ruleId: r.id,
        title: r.help,
        count: r.nodes.length,
        helpUrl: r.helpUrl,
      })),
      passedRules: results.passes.length,
      pageScreenshot: "page.png",
    };
  } finally {
    await browser.close();
  }
}
