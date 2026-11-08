import { describe, expect, it } from "vitest";
import { asImpact, score, type ScoredRule } from "./score";

const rule = (ruleId: string, impact: ScoredRule["impact"], failed = false, elements = 0): ScoredRule => ({
  ruleId,
  title: ruleId,
  impact,
  failed,
  elements,
});

describe("automated score", () => {
  it("is 100 when every applicable rule passed", () => {
    expect(score([rule("a", "critical"), rule("b", "minor")]).value).toBe(100);
  });

  it("weights rules by severity: losing a critical rule costs more than a minor one", () => {
    const rules = [rule("crit", "critical"), rule("min", "minor"), rule("ser", "serious"), rule("mod", "moderate")];
    // total weight 10 + 1 + 7 + 3 = 21
    const critFails = score(rules.map((r) => (r.ruleId === "crit" ? { ...r, failed: true, elements: 1 } : r)));
    const minFails = score(rules.map((r) => (r.ruleId === "min" ? { ...r, failed: true, elements: 1 } : r)));
    expect(critFails.value).toBe(52); // floor(100 * 11 / 21)
    expect(minFails.value).toBe(95); // floor(100 * 20 / 21)
  });

  it("counts a rule once, however many elements fail", () => {
    const one = score([rule("a", "serious", true, 1), rule("b", "serious")]);
    const many = score([rule("a", "serious", true, 500), rule("b", "serious")]);
    expect(one.value).toBe(many.value);
  });

  it("never shows 100 when anything failed", () => {
    const rules = Array.from({ length: 300 }, (_, i) => rule(`r${i}`, "critical"));
    rules.push(rule("tiny", "minor", true, 1));
    expect(score(rules).value).toBe(99);
  });

  it("lists the biggest wins first, with the points each fix would add", () => {
    const s = score([rule("min", "minor", true, 40), rule("crit", "critical", true, 2), rule("ok", "serious")]);
    // total 1 + 10 + 7 = 18
    expect(s.wins.map((w) => w.ruleId)).toEqual(["crit", "min"]);
    expect(s.wins[0].points).toBe(55.6);
    expect(s.rulesFailed).toBe(2);
    expect(s.rulesCounted).toBe(3);
  });

  it("has no score when nothing applied", () => {
    expect(score([]).value).toBeNull();
  });

  it("treats an unknown severity as moderate", () => {
    expect(asImpact(null)).toBe("moderate");
    expect(asImpact("serious")).toBe("serious");
  });
});
