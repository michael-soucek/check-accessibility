// Command-line entry point.
//
// Usage:  npm run scan -- https://example.com
//
// Scans one page, prints a readable summary in the terminal, and writes a
// full HTML report (with highlighted screenshots) to output/<hostname>/.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { runScan } from "./lib/runScan.js";
import { reportHtml } from "./lib/reportHtml.js";

const url = process.argv[2];
if (!url || !/^https?:\/\//.test(url)) {
  console.error("Usage: npm run scan -- https://example.com");
  process.exit(1);
}

const outDir = path.join("output", new URL(url).hostname);
await mkdir(outDir, { recursive: true });

console.log(`Scanning ${url} ...`);
const report = await runScan(url, outDir);

// Short terminal summary: one block per problem, with the first location and fix.
for (const [i, issue] of report.issues.entries()) {
  const first = issue.instances[0];
  console.log(`\n${i + 1}. [${issue.impact.toUpperCase()}] ${issue.title} (WCAG ${issue.wcag.join(", ") || "n/a"})`);
  console.log(`   ${issue.instances.length} element(s). First: ${first.selector}`);
  if (first.location) {
    const l = first.location;
    console.log(`   Where: ${l.region}${l.nearestHeading ? `, under "${l.nearestHeading}"` : ""}`);
  }
  const why = first.reasons.problems[0] ?? `none of the ${first.reasons.anyOf.length} accepted ways to fix it are present`;
  console.log(`   Why: ${why}`);
  if (first.contrast?.suggestion)
    console.log(`   Fix: change ${first.contrast.foreground} to ${first.contrast.suggestion}`);
  else if (issue.guide) console.log(`   Fix: ${issue.guide.fix}`);
}

await writeFile(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
await writeFile(path.join(outDir, "report.html"), reportHtml(report));
console.log(`\n${report.issues.length} problems found. Full report: ${path.resolve(outDir, "report.html")}`);
