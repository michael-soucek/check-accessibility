import { describe, expect, it } from "vitest";
import { CRITERIA } from "./wcag";
import { MANUAL_TESTS } from "../data/manualTests";
import { cleanAnswers, combine, needsPerson, toCsv } from "./manualReview";
import type { CriterionStatus } from "./conformance";

const c = (num: string, status: CriterionStatus) => ({ num, name: `SC ${num}`, level: "A" as const, status });
const crits = [c("1.1.1", "passed-automated"), c("2.1.1", "manual"), c("1.4.3", "fail")];

describe("manual checklist", () => {
  it("has plain-language test steps for every WCAG criterion", () => {
    const missing = CRITERIA.filter((x) => !MANUAL_TESTS[x.num]?.steps.length).map((x) => x.num);
    expect(missing).toEqual([]);
  });

  it("leaves out criteria the scan already failed", () => {
    expect(needsPerson(crits).map((x) => x.num)).toEqual(["1.1.1", "2.1.1"]);
  });

  it("an automated failure means 'does not conform', whatever you mark", () => {
    const r = combine(crits, { "1.1.1": { result: "pass" }, "2.1.1": { result: "pass" } }, "2.2", "A");
    expect(r.state).toBe("fails");
    expect(r.text).toMatch(/1 found by the automated scan/);
  });

  it("is 'incomplete' until every criterion is checked", () => {
    const ok = [c("1.1.1", "passed-automated"), c("2.1.1", "manual")];
    const r = combine(ok, { "1.1.1": { result: "pass" } }, "2.2", "AA");
    expect(r.state).toBe("incomplete");
    expect(r.checked).toBe(1);
    expect(r.total).toBe(2);
  });

  it("a failure you mark counts, and 'doesn't apply' counts as checked", () => {
    const ok = [c("1.1.1", "passed-automated"), c("1.2.2", "not-present")];
    expect(combine(ok, { "1.1.1": { result: "fail" } }, "2.2", "AA").state).toBe("fails");
    const done = combine(ok, { "1.1.1": { result: "pass" }, "1.2.2": { result: "na" } }, "2.2", "AA");
    expect(done.state).toBe("conforms");
    expect(done.text).toMatch(/your judgment/);
  });

  it("ignores junk in browser storage", () => {
    const nums = new Set(["1.1.1"]);
    expect(cleanAnswers({ "1.1.1": { result: "maybe", note: "hi" }, "9.9.9": { result: "pass" } }, nums)).toEqual({
      "1.1.1": { note: "hi" },
    });
    expect(cleanAnswers("nonsense", nums)).toEqual({});
  });

  it("writes a CSV that can't smuggle in spreadsheet formulas", () => {
    const csv = toCsv(crits, { "1.1.1": { result: "pass", note: '=HYPERLINK("x")' } }, (x) => x.status);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain(`"'=HYPERLINK(""x"")"`);
    expect(lines[3]).toContain("failed automatically");
  });
});
