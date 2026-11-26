// The scan engine. Loads a page, runs axe-core, and turns axe's raw output
// into "issues" a person can act on: WHERE each problem is, WHY it failed,
// and HOW to fix it.

import { chromium, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import type { NodeResult, Result } from "axe-core";
import { mkdir, open } from "node:fs/promises";
import path from "node:path";
import { fixFor, type FixGuide } from "./fixes";
import { asImpact, score, type Score, type ScoredRule } from "./score";
import { contrastRatio, parseHex, suggestForeground } from "./contrast";
import { assertPublicHost } from "./safeUrl";
import { SCANNER_UA_SUFFIX } from "./site";
import { pngSize, type ImageSize } from "./pngSize";
import {
  criteriaInScope,
  criterion,
  rulesForScope,
  tagToCriterion,
  WCAG_SOURCE,
  type Level,
  type Version,
} from "./wcag";
import {
  criteriaResults,
  levelSummaries,
  verdict,
  type CriterionResult,
  type LevelSummary,
  type RuleOutcome,
} from "./conformance";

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
  /** The crop's pixel size, so the report can reserve its space (missing in reports saved before 2026-11-26). */
  screenshotSize?: ImageSize | null;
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
  score: Score; // documented 0-100 automated score (see score.ts)
  levels: LevelSummary[]; // counts per level (A, AA, AAA up to the target)
  criteria: CriterionResult[]; // EVERY success criterion in scope, with a status
  issues: Issue[];
  needsReview: { ruleId: string; title: string; count: number; helpUrl: string; criteria: string[] }[];
  rulesRun: number;
  warnings: string[]; // things the user should know, e.g. "this looks like a login page"
  pageScreenshot: string;
  links?: string[]; // same-site links found on the page; a site scan picks its next pages from these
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

/** A PNG file's width and height, from its first 24 bytes (null if unreadable). */
export async function imageSize(file: string): Promise<ImageSize | null> {
  try {
    const f = await open(file);
    try {
      const head = new Uint8Array(24);
      await f.read(head, 0, 24, 0);
      return pngSize(head);
    } finally {
      await f.close();
    }
  } catch {
    return null;
  }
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

/** A scan that couldn't run, with a message we can show the user as-is. */
export class ScanError extends Error {
  constructor(
    public kind: "unreachable" | "http" | "blocked" | "timeout" | "unsafe",
    message: string,
  ) {
    super(message);
  }
}

export type RunScanExtras = {
  onProgress?: (message: string) => void;
  /** Allow file:// URLs and skip network checks. Only for our own self-check. */
  allowLocalFiles?: boolean;
};

// Pages that bot-protection services show instead of the real site.
const CHALLENGE_TITLES = /just a moment|attention required|access denied|are you a robot|verify you are human|ddos-guard/i;

export async function runScan(
  url: string,
  outDir: string,
  options: ScanOptions = DEFAULT_OPTIONS,
  extras: RunScanExtras = {},
): Promise<ScanReport> {
  const progress = extras.onProgress ?? (() => {});
  const shotsDir = path.join(outDir, "shots");
  await mkdir(shotsDir, { recursive: true });

  // Work out exactly which criteria and rules apply to this target.
  const scopeList = criteriaInScope(options.version, options.level);
  const scope = new Set(scopeList.map((c) => c.num));
  const rules = rulesForScope(options.version, options.level, options.bestPractice);

  const browser = await chromium.launch();
  try {
    // Chrome's real user agent with our name and a contact page added at the
    // end, so a site owner who sees our visits in their logs can find out who
    // we are and ask us to stop. We don't pretend to be someone else.
    const probe = await browser.newPage();
    const realUserAgent = await probe.evaluate(() => navigator.userAgent);
    await probe.close();
    const context = await browser.newContext({
      viewport: VIEWPORT,
      serviceWorkers: "block", // a service worker could make requests our guard can't see
      userAgent: `${realUserAgent} ${SCANNER_UA_SUFFIX}`,
    });

    // SSRF guard on EVERY request the page makes, not just the first one:
    // a public page could redirect to, or load an image from, a private address.
    if (!extras.allowLocalFiles) {
      const checked = new Map<string, Promise<boolean>>();
      await context.route("**/*", async (route) => {
        const reqUrl = new URL(route.request().url());
        if (reqUrl.protocol === "data:" || reqUrl.protocol === "blob:") return route.continue();
        if (reqUrl.protocol !== "http:" && reqUrl.protocol !== "https:") return route.abort("blockedbyclient");
        if (!checked.has(reqUrl.hostname)) {
          checked.set(
            reqUrl.hostname,
            assertPublicHost(reqUrl.hostname).then(
              () => true,
              () => false,
            ),
          );
        }
        return (await checked.get(reqUrl.hostname)) ? route.continue() : route.abort("blockedbyclient");
      });
    }

    const page = await context.newPage();
    progress("Loading the page");
    let response;
    try {
      response = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
    } catch (e) {
      const msg = String(e);
      if (/Timeout/i.test(msg)) throw new ScanError("timeout", "The page took longer than 30 seconds to load.");
      if (/ERR_BLOCKED_BY_CLIENT/.test(msg))
        throw new ScanError("unsafe", "That address, or a page it redirected to, points to a private or internal network, so we stopped.");
      throw new ScanError("unreachable", "We couldn't load that page. Check the address and that the site is online.");
    }

    const status = response?.status() ?? 0;
    const title = await page.title();
    if (CHALLENGE_TITLES.test(title) || (await page.locator("#challenge-form, #cf-challenge-running").count()) > 0) {
      throw new ScanError(
        "blocked",
        "This site showed a bot-protection check instead of its content, so there was nothing real to scan. A browser extension that scans the page in your own browser can handle sites like this.",
      );
    }
    if (status >= 400) {
      const what =
        status === 401 || status === 403
          ? "needs a login or refused our visit"
          : status === 404
            ? "was not found"
            : status >= 500
              ? "had a server error"
              : "returned an error";
      throw new ScanError("http", `The page ${what} (HTTP ${status}). We only scan pages that load successfully.`);
    }

    // Not an error, but worth telling the user.
    const warnings: string[] = [];
    if ((await page.locator('input[type="password"]:visible').count()) > 0) {
      warnings.push(
        "This page shows a password field, so it may be a login page rather than the content you meant to check. Pages behind a login can't be scanned from a web address.",
      );
    }
    if (page.url() !== url) warnings.push(`The address redirected to ${page.url()}. That's the page we scanned.`);

    // The overview screenshot is nice to have, never essential: some heavy
    // pages refuse a capture. Don't let it fail the whole scan.
    await page.screenshot({ path: path.join(outDir, "page.png"), timeout: 10_000 }).catch(() => {});
    // Same-site links, read from the RENDERED page (so links added by
    // JavaScript count too). A site scan uses them to choose more pages.
    const links = await page
      .evaluate(() => {
        const out = new Set<string>();
        for (const a of Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))) {
          if (a.host === location.host && /^https?:$/.test(a.protocol)) out.add(a.href.split("#")[0]);
          if (out.size >= 300) break;
        }
        return [...out];
      })
      .catch(() => [] as string[]);

    progress(`Running ${rules.length} accessibility rules`);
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
    for (const [vi, v] of violations.entries()) {
      progress(`Locating problem ${vi + 1} of ${violations.length} on the page`);
      const instances: Instance[] = [];
      for (const [i, node] of v.nodes.entries()) {
        // A selector with more than one part means the element is inside an
        // iframe or shadow DOM; we can still report it but not locate/screenshot it.
        const simple = node.target.length === 1 && typeof node.target[0] === "string";
        const selector = node.target.map(String).join(" >>> ");

        let location: Location | null = null;
        let screenshot: string | null = null;
        let screenshotSize: ImageSize | null = null;
        if (simple) {
          location = await locate(page, selector).catch(() => null);
          if (i < SHOTS_PER_RULE && shotsTaken < MAX_SHOTS) {
            const name = `${v.id}-${i + 1}.png`;
            const ok = await highlightShot(page, selector, path.join(shotsDir, name)).catch(() => false);
            if (ok) {
              screenshot = `shots/${name}`;
              screenshotSize = await imageSize(path.join(shotsDir, name));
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
          screenshotSize,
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

    // Score: each WCAG rule that applied counts once, weighted by severity.
    // axe only reports severity for FAILED rules, so read every rule's own
    // severity from the copy of axe now loaded in the page.
    const ruleImpact: Record<string, unknown> = await page
      .evaluate(() => {
        const rules = (window as unknown as { axe?: { _audit?: { rules?: { id: string; impact?: string }[] } } }).axe
          ?._audit?.rules;
        return Object.fromEntries((rules ?? []).map((r) => [r.id, r.impact]));
      })
      .catch(() => ({}));
    const failedIds = new Set(results.violations.map((v) => v.id));
    const scored: ScoredRule[] = [];
    for (const r of [...results.violations, ...results.passes]) {
      if (inScopeCriteria(r.tags, scope).length === 0) continue; // best practice: not scored
      if (scored.some((x) => x.ruleId === r.id)) continue; // a rule can be in both lists; failed wins (listed first)
      scored.push({
        ruleId: r.id,
        title: r.help,
        impact: asImpact(r.impact ?? ruleImpact[r.id]),
        failed: failedIds.has(r.id),
        elements: failedIds.has(r.id) ? r.nodes.length : 0,
      });
    }

    return {
      url,
      finalUrl: page.url(),
      pageTitle: await page.title(),
      scannedAt: new Date().toISOString(),
      axeVersion: results.testEngine.version,
      target: options,
      wcagSource: WCAG_SOURCE,
      verdict: verdict(criteria, options.version, options.level),
      score: score(scored),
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
      warnings,
      pageScreenshot: "page.png",
      links,
    };
  } finally {
    await browser.close();
  }
}
