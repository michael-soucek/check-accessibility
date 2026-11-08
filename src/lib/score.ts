// The automated score: one number from 0 to 100, always calculated the same
// documented way, so two scans can be compared.
//
// How it works:
// 1. Take every automated WCAG rule that APPLIED to this page (it found
//    matching elements). Rules with nothing to test, rules a person must
//    review, and best-practice rules don't count.
// 2. Each rule counts ONCE, whether it failed on 1 element or 100, weighted by
//    how badly a failure hurts people (axe-core's severity for the rule):
//    critical 10, serious 7, moderate 3, minor 1. These are the same weights
//    Google Lighthouse uses, so the numbers are familiar.
// 3. Score = weight of rules that passed / weight of all rules that applied.
//
// Why per rule and not per element: per element, a long page with one
// repeated mistake would score far lower than a short page with the same
// mistake. Per rule, the score says "how many KINDS of problem", which is
// what the work to fix them looks like (one CSS change fixes 100 elements).
//
// Honesty: this measures automated checks only. 100 means "no automated
// failures", NOT "accessible" and NOT "conforms to WCAG".

export type Impact = "critical" | "serious" | "moderate" | "minor";

export const IMPACT_WEIGHT: Record<Impact, number> = { critical: 10, serious: 7, moderate: 3, minor: 1 };

export type ScoredRule = {
  ruleId: string;
  title: string;
  impact: Impact;
  failed: boolean; // true if it failed on at least one element
  elements: number; // how many elements failed (0 if it passed)
};

export type Win = { ruleId: string; title: string; impact: Impact; elements: number; points: number };

export type Score = {
  value: number | null; // null when no automated rule applied (nothing to score)
  rulesCounted: number;
  rulesFailed: number;
  wins: Win[]; // failed rules, the ones that would raise the score most first
};

export function asImpact(v: unknown): Impact {
  return v === "critical" || v === "serious" || v === "moderate" || v === "minor" ? v : "moderate";
}

export function score(rules: ScoredRule[]): Score {
  const total = rules.reduce((s, r) => s + IMPACT_WEIGHT[r.impact], 0);
  if (total === 0) return { value: null, rulesCounted: 0, rulesFailed: 0, wins: [] };

  const failed = rules.filter((r) => r.failed);
  const lost = failed.reduce((s, r) => s + IMPACT_WEIGHT[r.impact], 0);
  // Round down, so a page with any failure can never show 100.
  const value = Math.floor((100 * (total - lost)) / total);

  const wins = failed
    .map((r) => ({
      ruleId: r.ruleId,
      title: r.title,
      impact: r.impact,
      elements: r.elements,
      points: Math.round((1000 * IMPACT_WEIGHT[r.impact]) / total) / 10, // one decimal
    }))
    .sort((a, b) => b.points - a.points || b.elements - a.elements);

  return { value, rulesCounted: rules.length, rulesFailed: failed.length, wins };
}
