// WCAG versions and conformance levels. Kept in its own tiny file so the
// browser can import it without pulling in axe-core or the full criteria data.

export type Level = "A" | "AA" | "AAA";
export type Version = "2.0" | "2.1" | "2.2";
export const LEVELS: Level[] = ["A", "AA", "AAA"];
export const VERSIONS: Version[] = ["2.0", "2.1", "2.2"];
