import { describe, expect, it } from "vitest";
import { contrastRatio, parseHex, suggestForeground } from "./contrast.js";

describe("contrast", () => {
  it("black on white is 21:1 and white on white is 1:1", () => {
    expect(contrastRatio(parseHex("#000"), parseHex("#fff"))).toBeCloseTo(21, 5);
    expect(contrastRatio(parseHex("#fff"), parseHex("#fff"))).toBeCloseTo(1, 5);
  });

  it("matches known WebAIM values", () => {
    // #777777 on white is the classic "just fails" grey: 4.48:1
    expect(contrastRatio(parseHex("#777777"), parseHex("#ffffff"))).toBeCloseTo(4.48, 2);
  });

  it("suggests a passing colour that is only slightly darker", () => {
    const s = suggestForeground("#777777", "#ffffff", 4.5)!;
    expect(contrastRatio(parseHex(s), parseHex("#ffffff"))).toBeGreaterThanOrEqual(4.5);
    expect(s).toBe("#767676"); // the well-known lightest AA grey on white
  });

  it("lightens text on a dark background", () => {
    const s = suggestForeground("#555555", "#000000", 4.5)!;
    expect(contrastRatio(parseHex(s), parseHex("#000000"))).toBeGreaterThanOrEqual(4.5);
    expect(parseHex(s).r).toBeGreaterThan(0x55);
  });
});
