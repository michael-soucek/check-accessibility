// WCAG versions, conformance levels, and how axe-core rules map onto them.
//
// Two facts from the standard drive everything here:
//  1. Levels are cumulative. Conforming at AA means meeting every Level A
//     AND every Level AA success criterion. AAA includes A and AA.
//  2. Versions are cumulative too. 2.1 = 2.0 + 17 new criteria,
//     2.2 = 2.1 + 9 new criteria - 4.1.1 Parsing (removed as obsolete).

// Server-only: imports axe-core. The browser should import ./levels instead.
import axe from "axe-core";
import data from "../data/wcag-criteria.json" with { type: "json" };
import { LEVELS, type Level, type Version } from "./levels";

export { LEVELS, VERSIONS, type Level, type Version } from "./levels";

export type Criterion = (typeof data.criteria)[number] & { level: Level };
export const CRITERIA = data.criteria as Criterion[];
export const WCAG_SOURCE = { url: data.source, fetched: data.fetched };

const byNum = new Map(CRITERIA.map((c) => [c.num, c]));
export const criterion = (num: string) => byNum.get(num);

/** Every success criterion that applies to a target, e.g. WCAG 2.2 at Level AA. */
export function criteriaInScope(version: Version, level: Level): Criterion[] {
  const maxLevel = LEVELS.indexOf(level);
  return CRITERIA.filter((c) => c.versions.includes(version) && LEVELS.indexOf(c.level) <= maxLevel);
}

// axe tags each rule with the criteria it tests: "wcag143" means 1.4.3.
export function tagToCriterion(tag: string): string | null {
  const m = /^wcag(\d)(\d)(\d{1,2})$/.exec(tag);
  return m ? `${m[1]}.${m[2]}.${m[3]}` : null;
}

export type RuleInfo = {
  ruleId: string;
  criteria: string[]; // e.g. ["1.4.3"]
  bestPractice: boolean; // true = not required by WCAG
};

// All axe rules we trust. "experimental" rules are still being tuned and can
// give false positives; "deprecated" rules are being retired. We skip both.
export const AXE_RULES: RuleInfo[] = axe
  .getRules()
  .filter((r) => !r.tags.includes("experimental") && !r.tags.includes("deprecated"))
  .map((r) => ({
    ruleId: r.ruleId,
    criteria: r.tags.map(tagToCriterion).filter((n): n is string => n !== null),
    bestPractice: r.tags.includes("best-practice"),
  }));

/**
 * Which axe rules to run for a target. We choose rules by the criteria they
 * test, using W3C's levels, rather than trusting axe's own level tags.
 */
export function rulesForScope(version: Version, level: Level, includeBestPractice: boolean) {
  const scope = new Set(criteriaInScope(version, level).map((c) => c.num));
  return AXE_RULES.filter(
    (r) => r.criteria.some((n) => scope.has(n)) || (includeBestPractice && r.bestPractice && r.criteria.length === 0),
  );
}

/** The criteria in scope that at least one trusted axe rule can test. */
export function automatableCriteria(version: Version, level: Level): Set<string> {
  const scope = new Set(criteriaInScope(version, level).map((c) => c.num));
  const out = new Set<string>();
  for (const r of AXE_RULES) for (const n of r.criteria) if (scope.has(n)) out.add(n);
  return out;
}
