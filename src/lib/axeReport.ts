// Turns axe-core's raw results into the report a person reads: issues with
// WHERE / WHY / HOW TO FIX, a status for every WCAG criterion, and the score.
//
// Browser-safe on purpose (no Playwright, no Node APIs), so the SAME code runs
// in two places:
//   - the server scanner (runScan.ts), on pages it loads itself
//   - the browser extension, on the page open in the person's own browser
// One builder means a page gets the same verdict and score either way.

import type { NodeResult, Result } from "axe-core";
import { fixFor } from "./fixes";
import { asImpact, score, type ScoredRule } from "./score";
import { contrastRatio, parseHex, suggestForeground } from "./contrast";
import { criteriaInScope, criterion, rulesForScope, tagToCriterion, WCAG_SOURCE } from "./wcag";
import { criteriaResults, levelSummaries, verdict, type RuleOutcome } from "./conformance";
import type {
  ContrastDetail,
  Instance,
  Issue,
  IssueCriterion,
  Location,
  Reasons,
  ScanOptions,
  ScanReport,
} from "./runScan";

const IMPACT_ORDER = ["critical", "serious", "moderate", "minor"];

/** The four lists axe returns. Plain data, so it can cross from a page to an extension. */
export type AxeRun = {
  violations: Result[];
  incomplete: Result[];
  passes: Result[];
  inapplicable: Result[];
};

/** The axe rule ids to run for a target (chosen by W3C's levels, see wcag.ts). */
export const ruleIdsFor = (o: ScanOptions) => rulesForScope(o.version, o.level, o.bestPractice).map((r) => r.ruleId);

/**
 * How to find an element again. axe gives a list: one CSS selector per
 * document level. Inside shadow DOM an entry is itself a list (host, then
 * the selector inside it). We flatten that and join with " >>> ", the same
 * notation Playwright and the extension use to walk into shadow roots.
 */
export const selectorOf = (target: NodeResult["target"]) => (target as unknown[]).flat(2).map(String).join(" >>> ");

// The WCAG criteria a rule tests, limited to the ones in the chosen target.
// e.g. meta-refresh tests 2.2.1 (A), 2.2.4 (AAA) and 3.2.5 (AAA); at an AA
// target only 2.2.1 counts.
export function inScopeCriteria(tags: string[], scope: Set<string>): IssueCriterion[] {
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
export function reasonsFrom(node: NodeResult): Reasons {
  const problems = [...node.all, ...node.none].map((c) => c.message);
  const anyOf = node.any.map((c) => c.message);
  // A single "any" check is just another problem.
  if (anyOf.length === 1) return { problems: [...problems, anyOf[0]], anyOf: [] };
  return { problems, anyOf };
}

export function contrastFrom(node: NodeResult): ContrastDetail | null {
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
  try {
    const bg = parseHex(d.bgColor);
    return {
      foreground: d.fgColor,
      background: d.bgColor,
      ratio: round(contrastRatio(parseHex(d.fgColor), bg)),
      required,
      suggestion,
      suggestionRatio: suggestion ? round(contrastRatio(parseHex(suggestion), bg)) : null,
    };
  } catch {
    return null; // a colour we can't parse: report the failure without numbers
  }
}

/** Where an element is and, optionally, a picture of it. Filled in by whoever has the page open. */
export type Placement = { location: Location | null; screenshot: string | null };
export type Place = (ruleId: string, nodeIndex: number, node: NodeResult, selector: string) => Placement;

export type Findings = Pick<
  ScanReport,
  "verdict" | "score" | "levels" | "criteria" | "issues" | "needsReview" | "rulesRun" | "wcagSource" | "target"
>;

/**
 * Everything in the report that comes from axe's results.
 * `ruleImpact` is every rule's own severity, read from the copy of axe that
 * ran (axe only reports severity for FAILED rules, and the score needs it for
 * passed rules too).
 */
export function buildFindings(
  run: AxeRun,
  options: ScanOptions,
  ruleImpact: Record<string, unknown>,
  place: Place = () => ({ location: null, screenshot: null }),
): Findings {
  const scopeList = criteriaInScope(options.version, options.level);
  const scope = new Set(scopeList.map((c) => c.num));

  // Worst first, then by how many elements are affected.
  const violations = [...run.violations].sort(
    (a, b) =>
      IMPACT_ORDER.indexOf(a.impact ?? "minor") - IMPACT_ORDER.indexOf(b.impact ?? "minor") ||
      b.nodes.length - a.nodes.length,
  );

  const issues: Issue[] = violations.map((v) => {
    const instances: Instance[] = v.nodes.map((node, i) => {
      const selector = selectorOf(node.target);
      return {
        selector,
        html: node.html,
        reasons: reasonsFrom(node),
        ...place(v.id, i, node, selector),
        contrast: v.id.startsWith("color-contrast") ? contrastFrom(node) : null,
      };
    });
    const criteria = inScopeCriteria(v.tags, scope);
    return {
      ruleId: v.id,
      title: v.help,
      impact: v.impact ?? "minor",
      criteria,
      bestPractice: criteria.length === 0,
      helpUrl: v.helpUrl,
      guide: fixFor(v.id),
      instances,
    };
  });
  // WCAG failures first; best-practice findings after them.
  issues.sort((a, b) => Number(a.bestPractice) - Number(b.bestPractice));

  // Per-criterion status: feed every rule's outcome into conformance.ts.
  const outcomes: { ruleId: string; outcome: RuleOutcome; criteria: string[] }[] = [];
  const add = (list: Result[], outcome: RuleOutcome) => {
    for (const r of list) outcomes.push({ ruleId: r.id, outcome, criteria: inScopeCriteria(r.tags, scope).map((c) => c.num) });
  };
  add(run.violations, "failed");
  add(run.incomplete, "review");
  add(run.passes, "passed");
  add(run.inapplicable, "inapplicable");
  const criteria = criteriaResults(scopeList, outcomes);

  // Score: each WCAG rule that applied counts once, weighted by severity.
  const failedIds = new Set(run.violations.map((v) => v.id));
  const scored: ScoredRule[] = [];
  for (const r of [...run.violations, ...run.passes]) {
    if (inScopeCriteria(r.tags, scope).length === 0) continue; // best practice: not scored
    if (scored.some((x) => x.ruleId === r.id)) continue; // failed wins (listed first)
    scored.push({
      ruleId: r.id,
      title: r.help,
      impact: asImpact(r.impact ?? ruleImpact[r.id]),
      failed: failedIds.has(r.id),
      elements: failedIds.has(r.id) ? r.nodes.length : 0,
    });
  }

  return {
    target: options,
    wcagSource: WCAG_SOURCE,
    verdict: verdict(criteria, options.version, options.level),
    score: score(scored),
    levels: levelSummaries(criteria, options.level),
    criteria,
    issues,
    needsReview: run.incomplete.map((r) => ({
      ruleId: r.id,
      title: r.help,
      count: r.nodes.length,
      helpUrl: r.helpUrl,
      criteria: inScopeCriteria(r.tags, scope).map((c) => c.num),
    })),
    rulesRun: ruleIdsFor(options).length,
  };
}
