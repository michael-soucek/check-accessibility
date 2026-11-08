// Builds src/data/wcag-criteria.json from W3C's official machine-readable
// WCAG 2.2 data (the same file that powers W3C's "How to Meet WCAG" quick reference).
//
// Usage:  npm run wcag:data
//
// We commit the output so scans never depend on w3.org being reachable,
// and so any change to the standard shows up as a reviewable git diff.

import { writeFile, mkdir } from "node:fs/promises";

const SOURCE = "https://www.w3.org/WAI/WCAG22/wcag.json";

type W3CCriterion = {
  id: string;
  num: string;
  handle: string;
  title: string;
  content: string;
  level: string;
  versions: string[];
};
type W3CData = {
  principles: {
    num: string;
    handle: string;
    guidelines: { num: string; handle: string; successcriteria: W3CCriterion[] }[];
  }[];
};

// Strip HTML tags and tidy whitespace, so the text is readable in a report.
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`Download failed: ${res.status}`);
const data = (await res.json()) as W3CData;

const criteria = data.principles.flatMap((p) =>
  p.guidelines.flatMap((g) =>
    g.successcriteria.map((sc) => {
      const obsolete = sc.num === "4.1.1";
      return {
        num: sc.num,
        id: sc.id, // W3C's slug, used in Understanding/quickref URLs
        name: sc.handle.replace(" (Obsolete and removed)", ""),
        // 4.1.1 Parsing has no level in the 2.2 data because it was removed;
        // in WCAG 2.0 and 2.1 it was Level A.
        level: (obsolete ? "A" : sc.level) as "A" | "AA" | "AAA",
        versions: sc.versions,
        obsolete,
        principle: `${p.num}. ${p.handle}`,
        guideline: `${g.num} ${g.handle}`,
        summary: plain(sc.title),
        understandingUrl: `https://www.w3.org/WAI/WCAG22/Understanding/${sc.id}.html`,
        howToMeetUrl: `https://www.w3.org/WAI/WCAG22/quickref/#${sc.id}`,
      };
    }),
  ),
);

await mkdir("src/data", { recursive: true });
await writeFile(
  "src/data/wcag-criteria.json",
  JSON.stringify({ source: SOURCE, fetched: new Date().toISOString().slice(0, 10), criteria }, null, 2) + "\n",
);
console.log(`Wrote ${criteria.length} success criteria from ${SOURCE}`);
