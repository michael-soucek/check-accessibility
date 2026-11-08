// Eat our own cooking: scan the generated HTML report with our own scanner,
// at the strictest settings (WCAG 2.2 AAA plus best practices).
// An accessibility report that is itself inaccessible would be embarrassing.
//
// Usage:  npm run selfcheck -- output/www.w3.org/report.html
//         npm run selfcheck -- http://localhost:3600/   (our own website, while `npm run dev` runs)

import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { runScan } from "./lib/runScan";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run selfcheck -- path/to/report.html");
  process.exit(1);
}

const out = await mkdtemp(path.join(tmpdir(), "a11y-selfcheck-"));
const target = /^https?:\/\//.test(file) ? file : pathToFileURL(path.resolve(file)).href;
const report = await runScan(target, out, {
  version: "2.2",
  level: "AAA",
  bestPractice: true,
}, { allowLocalFiles: true });

if (report.issues.length === 0) {
  console.log("PASS: the report has no automated failures at WCAG 2.2 AAA, including best practices.");
} else {
  console.log(`FAIL: the report itself has ${report.issues.length} problem(s):`);
  for (const i of report.issues)
    console.log(` - ${i.title} [${i.ruleId}] x${i.instances.length}: ${i.instances[0].selector}`);
  process.exitCode = 1;
}
