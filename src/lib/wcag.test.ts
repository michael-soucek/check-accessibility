// These numbers are the official success-criterion counts published by W3C.
// If our data or level logic is wrong, these fail.
import { describe, expect, it } from "vitest";
import { automatableCriteria, criteriaInScope, criterion, rulesForScope, tagToCriterion } from "./wcag.js";

const count = (v: "2.0" | "2.1" | "2.2", l: "A" | "AA" | "AAA") => criteriaInScope(v, l).length;

describe("WCAG scope matches W3C's published counts", () => {
  it("WCAG 2.0 has 61 criteria: 25 A, 13 AA, 23 AAA", () => {
    expect(count("2.0", "A")).toBe(25);
    expect(count("2.0", "AA")).toBe(25 + 13);
    expect(count("2.0", "AAA")).toBe(61);
  });
  it("WCAG 2.1 has 78 criteria: 30 A, 20 AA, 28 AAA", () => {
    expect(count("2.1", "A")).toBe(30);
    expect(count("2.1", "AA")).toBe(50);
    expect(count("2.1", "AAA")).toBe(78);
  });
  it("WCAG 2.2 has 86 criteria: 31 A, 24 AA, 31 AAA (4.1.1 removed)", () => {
    expect(count("2.2", "A")).toBe(31);
    expect(count("2.2", "AA")).toBe(55);
    expect(count("2.2", "AAA")).toBe(86);
    expect(criteriaInScope("2.2", "AAA").some((c) => c.num === "4.1.1")).toBe(false);
  });
  it("knows criterion levels", () => {
    expect(criterion("1.4.3")?.level).toBe("AA");
    expect(criterion("1.4.6")?.level).toBe("AAA");
    expect(criterion("2.5.8")?.versions).toEqual(["2.2"]);
  });
});

describe("axe rule mapping", () => {
  it("parses axe tags into criterion numbers", () => {
    expect(tagToCriterion("wcag143")).toBe("1.4.3");
    expect(tagToCriterion("wcag1412")).toBe("1.4.12");
    expect(tagToCriterion("wcag2aa")).toBeNull();
  });
  it("only runs the AAA contrast rule when AAA is the target", () => {
    const ids = (l: "A" | "AA" | "AAA") => rulesForScope("2.2", l, false).map((r) => r.ruleId);
    expect(ids("AA")).toContain("color-contrast");
    expect(ids("AA")).not.toContain("color-contrast-enhanced");
    expect(ids("AAA")).toContain("color-contrast-enhanced");
    expect(ids("A")).not.toContain("color-contrast");
  });
  it("only runs the 2.2 target-size rule for WCAG 2.2", () => {
    expect(rulesForScope("2.1", "AA", false).map((r) => r.ruleId)).not.toContain("target-size");
    expect(rulesForScope("2.2", "AA", false).map((r) => r.ruleId)).toContain("target-size");
  });
  it("best-practice rules are opt-in", () => {
    expect(rulesForScope("2.2", "AA", false).some((r) => r.bestPractice && r.criteria.length === 0)).toBe(false);
    expect(rulesForScope("2.2", "AA", true).some((r) => r.ruleId === "region")).toBe(true);
  });
  it("automation covers only part of WCAG", () => {
    const auto = automatableCriteria("2.2", "AA").size;
    expect(auto).toBeGreaterThan(15);
    expect(auto).toBeLessThan(count("2.2", "AA"));
  });
});
