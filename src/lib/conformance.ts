// Turns axe's per-RULE results into per-SUCCESS-CRITERION results,
// and summarises them per conformance level.
//
// Honesty rule: automated testing can prove a FAILURE, but it can never
// prove a criterion is met. So the best status a criterion can get from us
// is "passed automated checks", never "conforms".

import { LEVELS, type Level, type Version } from "./levels";
import type { Criterion } from "./wcag";

export type RuleOutcome = "failed" | "review" | "passed" | "inapplicable";

export type CriterionStatus =
  | "fail" // at least one automated rule found a violation
  | "review" // automation found something it couldn't decide; a person must look
  | "passed-automated" // automated rules ran and passed; parts still need a person
  | "not-present" // automated rules found no relevant content (e.g. no video)
  | "manual"; // no automated rule exists for this criterion

export const STATUS_LABEL: Record<CriterionStatus, string> = {
  fail: "Fails",
  review: "Needs review",
  "passed-automated": "Passed automated checks (verify manually)",
  "not-present": "No relevant content detected (verify manually)",
  manual: "Manual check required (cannot be automated)",
};

export type CriterionResult = {
  num: string;
  name: string;
  level: Level;
  principle: string;
  guideline: string;
  summary: string;
  understandingUrl: string;
  howToMeetUrl: string;
  status: CriterionStatus;
  rules: Record<RuleOutcome, string[]>; // which axe rules produced which outcome
};

/**
 * @param scope     criteria in the chosen target (from criteriaInScope)
 * @param outcomes  for each rule that ran: its outcome and the criteria it tests
 */
export function criteriaResults(
  scope: Criterion[],
  outcomes: { ruleId: string; outcome: RuleOutcome; criteria: string[] }[],
): CriterionResult[] {
  return scope.map((c) => {
    const rules: Record<RuleOutcome, string[]> = { failed: [], review: [], passed: [], inapplicable: [] };
    for (const o of outcomes) if (o.criteria.includes(c.num)) rules[o.outcome].push(o.ruleId);

    // Worst outcome wins: one failing rule fails the criterion.
    const status: CriterionStatus = rules.failed.length
      ? "fail"
      : rules.review.length
        ? "review"
        : rules.passed.length
          ? "passed-automated"
          : rules.inapplicable.length
            ? "not-present"
            : "manual";

    return {
      num: c.num,
      name: c.name,
      level: c.level,
      principle: c.principle,
      guideline: c.guideline,
      summary: c.summary,
      understandingUrl: c.understandingUrl,
      howToMeetUrl: c.howToMeetUrl,
      status,
      rules,
    };
  });
}

export type LevelSummary = Record<CriterionStatus, number> & { level: Level; total: number };

/** Counts per level. Only the levels included in the target are returned. */
export function levelSummaries(results: CriterionResult[], target: Level): LevelSummary[] {
  return LEVELS.slice(0, LEVELS.indexOf(target) + 1).map((level) => {
    const own = results.filter((r) => r.level === level);
    const s: LevelSummary = {
      level,
      total: own.length,
      fail: 0,
      review: 0,
      "passed-automated": 0,
      "not-present": 0,
      manual: 0,
    };
    for (const r of own) s[r.status]++;
    return s;
  });
}

/** One plain-English verdict for the chosen target. */
export function verdict(results: CriterionResult[], version: Version, level: Level): string {
  const target = `WCAG ${version} Level ${level}`;
  const failing = results.filter((r) => r.status === "fail").length;
  const unresolved = results.filter((r) => r.status !== "fail").length;
  if (failing > 0) {
    return `Does not conform to ${target}: ${failing} success criteri${failing === 1 ? "on fails" : "a fail"} automated testing. Conformance requires every criterion at Level ${level}${level === "A" ? "" : " and below"} to be met.`;
  }
  return `No automated failures for ${target}, but conformance is not confirmed: ${unresolved} criteria still need checking by a person. Automated tools cannot prove a page conforms.`;
}
