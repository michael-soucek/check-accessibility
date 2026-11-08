// Command-line entry point.
//
// Usage:
//   npm run scan -- https://example.com                    (WCAG 2.2 AA, the default)
//   npm run scan -- https://example.com --level AAA
//   npm run scan -- https://example.com --version 2.1 --level AA
//   npm run scan -- https://example.com --best-practice    (also non-WCAG suggestions)
//
// Writes a full HTML report (with highlighted screenshots) to output/<hostname>/.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { runScan, DEFAULT_OPTIONS } from "./lib/runScan";
import { reportHtml } from "./lib/reportHtml";
import { LEVELS, VERSIONS, type Level, type Version } from "./lib/wcag";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    level: { type: "string", default: DEFAULT_OPTIONS.level },
    version: { type: "string", default: DEFAULT_OPTIONS.version },
    "best-practice": { type: "boolean", default: false },
  },
});

const url = positionals[0];
const level = values.level!.toUpperCase() as Level;
const version = values.version as Version;
if (!url || !/^https?:\/\//.test(url) || !LEVELS.includes(level) || !VERSIONS.includes(version)) {
  console.error("Usage: npm run scan -- https://example.com [--version 2.0|2.1|2.2] [--level A|AA|AAA] [--best-practice]");
  process.exit(1);
}

const outDir = path.join("output", new URL(url).hostname);
await mkdir(outDir, { recursive: true });

console.log(`Scanning ${url} against WCAG ${version} Level ${level} ...`);
const report = await runScan(url, outDir, { version, level, bestPractice: values["best-practice"]! });

console.log(`\n${report.verdict}\n`);
if (report.score.value !== null) {
  console.log(`Automated score: ${report.score.value}/100 (${report.score.rulesFailed} of ${report.score.rulesCounted} rules failed)`);
  for (const w of report.score.wins.slice(0, 3)) console.log(`  +${w.points} points: fix "${w.title}"`);
  console.log("");
}
for (const l of report.levels) {
  console.log(
    `  Level ${l.level.padEnd(3)}  ${l.total} criteria: ${l.fail} fail, ${l.review} need review, ` +
      `${l["passed-automated"]} passed automated checks, ${l["not-present"]} no content found, ${l.manual} manual only`,
  );
}

for (const [i, issue] of report.issues.entries()) {
  const first = issue.instances[0];
  const sc = issue.criteria.map((c) => `${c.num} ${c.name} (${c.level})`).join("; ") || "best practice, not WCAG";
  console.log(`\n${i + 1}. [${issue.impact.toUpperCase()}] ${issue.title}`);
  console.log(`   WCAG: ${sc}`);
  console.log(`   ${issue.instances.length} element(s). First: ${first.selector}`);
  if (first.location) {
    const l = first.location;
    console.log(`   Where: ${l.region}${l.nearestHeading ? `, under "${l.nearestHeading}"` : ""}`);
  }
  if (first.contrast?.suggestion)
    console.log(`   Fix: change ${first.contrast.foreground} to ${first.contrast.suggestion}`);
  else if (issue.guide) console.log(`   Fix: ${issue.guide.fix}`);
}

await writeFile(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
await writeFile(path.join(outDir, "report.html"), reportHtml(report));
console.log(`\nFull report: ${path.resolve(outDir, "report.html")}`);
