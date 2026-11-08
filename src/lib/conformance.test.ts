import { describe, expect, it } from "vitest";
import { criteriaResults, levelSummaries, verdict } from "./conformance.js";
import { criteriaInScope } from "./wcag.js";

const scope = criteriaInScope("2.2", "AA");
const find = (rs: ReturnType<typeof criteriaResults>, n: string) => rs.find((r) => r.num === n)!;

describe("per-criterion status", () => {
  const rs = criteriaResults(scope, [
    { ruleId: "color-contrast", outcome: "failed", criteria: ["1.4.3"] },
    { ruleId: "image-alt", outcome: "passed", criteria: ["1.1.1"] },
    { ruleId: "input-image-alt", outcome: "review", criteria: ["1.1.1"] },
    { ruleId: "video-caption", outcome: "inapplicable", criteria: ["1.2.2"] },
    { ruleId: "html-has-lang", outcome: "passed", criteria: ["3.1.1"] },
  ]);

  it("a failing rule fails the criterion", () => expect(find(rs, "1.4.3").status).toBe("fail"));
  it("review beats pass", () => expect(find(rs, "1.1.1").status).toBe("review"));
  it("pass is only 'passed automated checks'", () => expect(find(rs, "3.1.1").status).toBe("passed-automated"));
  it("no matching content is reported as such", () => expect(find(rs, "1.2.2").status).toBe("not-present"));
  it("criteria without rules are manual", () => expect(find(rs, "2.4.7").status).toBe("manual"));

  it("summarises by level, A and AA only for an AA target", () => {
    const s = levelSummaries(rs, "AA");
    expect(s.map((x) => x.level)).toEqual(["A", "AA"]);
    expect(s[0].total + s[1].total).toBe(55);
    expect(s[1].fail).toBe(1); // 1.4.3 is Level AA
  });

  it("never claims conformance", () => {
    expect(verdict(rs, "2.2", "AA")).toMatch(/^Does not conform/);
    const clean = criteriaResults(scope, [{ ruleId: "html-has-lang", outcome: "passed", criteria: ["3.1.1"] }]);
    expect(verdict(clean, "2.2", "AA")).toMatch(/conformance is not confirmed/);
  });
});
