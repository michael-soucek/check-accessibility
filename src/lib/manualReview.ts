// Step 8: the manual checklist. Combines what the machine found with what a
// person checked by hand, into one honest result.
//
// Rules:
//  - A criterion the machine already proved fails is NOT on the checklist.
//    It's a fact; it goes back to "fix it" (the Problems list), not "check it".
//  - Everything else needs a person: "manual" (no rule exists), "review"
//    (axe couldn't decide), "passed-automated" and "not-present" (a pass is
//    never proof).
//  - Any failure, machine or human, means the page does not conform.
//  - Only when a person has marked EVERY remaining criterion "passes" or
//    "doesn't apply" can we say it conforms, and we say whose judgment that is.
//
// Pure functions, no browser code, so they're unit-tested.

import type { CriterionResult } from "./conformance";
import type { Level } from "./levels";

export type ManualResult = "pass" | "fail" | "na";
export type ManualAnswer = { result?: ManualResult; note?: string };
export type Answers = Record<string, ManualAnswer>;

export const RESULT_LABEL: Record<ManualResult | "unchecked", string> = {
  unchecked: "Not checked yet",
  pass: "Passes",
  fail: "Fails",
  na: "Doesn’t apply",
};

type Crit = Pick<CriterionResult, "num" | "name" | "level" | "status">;

/** The criteria a person still needs to check (everything the machine didn't already fail). */
export const needsPerson = <C extends Crit>(criteria: C[]): C[] => criteria.filter((c) => c.status !== "fail");

export type Review = {
  state: "fails" | "incomplete" | "conforms";
  automatedFails: number;
  manualFails: number;
  checked: number; // marked pass, fail or n/a
  total: number; // criteria on the checklist
  text: string;
};

export function combine(criteria: Crit[], answers: Answers, version: string, level: Level): Review {
  const target = `WCAG ${version} Level ${level}`;
  const list = needsPerson(criteria);
  const automatedFails = criteria.length - list.length;
  const result = (num: string) => answers[num]?.result;
  const manualFails = list.filter((c) => result(c.num) === "fail").length;
  const checked = list.filter((c) => result(c.num)).length;
  const total = list.length;
  const left = total - checked;
  const fails = automatedFails + manualFails;

  if (fails > 0) {
    const parts = [
      automatedFails && `${automatedFails} found by the automated scan`,
      manualFails && `${manualFails} found by your manual review`,
    ].filter(Boolean);
    return {
      state: "fails",
      automatedFails,
      manualFails,
      checked,
      total,
      text: `Does not conform to ${target}: ${fails} success criteri${fails === 1 ? "on fails" : "a fail"} (${parts.join(", ")}).${left ? ` ${left} still to check.` : ""}`,
    };
  }
  if (left > 0) {
    return {
      state: "incomplete",
      automatedFails,
      manualFails,
      checked,
      total,
      text: `Not finished: ${checked} of ${total} criteria checked, no failures so far. ${left} still to check before you can say the page conforms to ${target}.`,
    };
  }
  return {
    state: "conforms",
    automatedFails,
    manualFails,
    checked,
    total,
    text: `Conforms to ${target}, based on the automated scan plus your manual review of all ${total} remaining criteria. That conclusion rests on your judgment; for a formal claim, have it confirmed by an experienced tester and screen-reader users.`,
  };
}

// Results as a spreadsheet file. CSV: opens in Excel, Numbers and Google Sheets.
const cell = (s: string) => {
  // Neutralise spreadsheet formulas (a note starting with "=" would run as one).
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function toCsv(criteria: Crit[], answers: Answers, automatedLabel: (c: Crit) => string): string {
  const rows = [["Criterion", "Name", "Level", "Automated result", "Manual result", "Notes"]];
  for (const c of criteria) {
    const a = answers[c.num];
    const manual = c.status === "fail" ? "(not needed: failed automatically)" : RESULT_LABEL[a?.result ?? "unchecked"];
    rows.push([c.num, c.name, c.level, automatedLabel(c), manual, a?.note ?? ""]);
  }
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** Only keep well-formed answers for criteria that exist (browser storage can hold anything). */
export function cleanAnswers(raw: unknown, nums: Set<string>): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [num, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!nums.has(num) || !v || typeof v !== "object") continue;
    const { result, note } = v as Record<string, unknown>;
    const a: ManualAnswer = {};
    if (result === "pass" || result === "fail" || result === "na") a.result = result;
    if (typeof note === "string" && note) a.note = note.slice(0, 2000);
    if (a.result || a.note) out[num] = a;
  }
  return out;
}
