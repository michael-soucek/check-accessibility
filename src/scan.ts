// Step 1: scan ONE web page for accessibility problems.
//
// Usage:  npx tsx src/scan.ts https://example.com
//
// How it works, in four moves:
//   1. Launch a real (headless) Chromium browser with Playwright.
//   2. Load the page and wait for it to finish rendering, so JavaScript-built
//      content, computed colours, etc. all exist - just like a real visitor sees.
//   3. Inject axe-core (the open-source rules engine) into the page and run it
//      against the WCAG 2.0 / 2.1 / 2.2 Level A + AA rules.
//   4. Print what failed, grouped by severity, and save the raw JSON.

import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";

// axe tags each rule with the WCAG version + level it belongs to.
// We test against "WCAG 2.2 AA", which includes everything from 2.0 and 2.1.
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// axe gives every failed rule an "impact". We print the worst first.
const IMPACT_ORDER = ["critical", "serious", "moderate", "minor"] as const;

async function scan(url: string) {
  const browser = await chromium.launch();
  try {
    // A "context" is an isolated browser session (like a fresh incognito
    // window: no cookies, no cache). axe-core requires one explicitly.
    const context = await browser.newContext();
    const page = await context.newPage();
    // "load" = HTML, CSS, images and scripts have loaded. 30 s timeout.
    await page.goto(url, { waitUntil: "load", timeout: 30_000 });

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    return results;
  } finally {
    // Always close the browser, even if the page fails to load.
    await browser.close();
  }
}

function printReport(url: string, results: Awaited<ReturnType<typeof scan>>) {
  const { violations, passes, incomplete } = results;

  console.log(`\nAccessibility scan: ${url}`);
  console.log(`  Failed rules:          ${violations.length}`);
  console.log(`  Passed rules:          ${passes.length}`);
  console.log(`  Needs a human to check: ${incomplete.length}\n`);

  for (const impact of IMPACT_ORDER) {
    const group = violations.filter((v) => v.impact === impact);
    if (group.length === 0) continue;

    console.log(`== ${impact.toUpperCase()} (${group.length}) ==`);
    for (const v of group) {
      // Pull the WCAG success criterion out of the tags, e.g. "wcag143" -> 1.4.3
      const criteria = v.tags
        .filter((t) => /^wcag\d{3,4}$/.test(t))
        .map((t) => t.replace("wcag", "").split("").join("."));
      console.log(`- ${v.help}  [${v.id}]  WCAG ${criteria.join(", ") || "n/a"}`);
      console.log(`    ${v.nodes.length} element(s). First one: ${v.nodes[0]?.target.join(" ")}`);
      console.log(`    Learn more: ${v.helpUrl}`);
    }
    console.log();
  }
}

const url = process.argv[2];
if (!url || !/^https?:\/\//.test(url)) {
  console.error("Usage: npx tsx src/scan.ts https://example.com");
  process.exit(1);
}

const results = await scan(url);
printReport(url, results);

// Save the full raw result so we can study exactly what axe returns.
await mkdir("output", { recursive: true });
const file = `output/${new URL(url).hostname}.json`;
await writeFile(file, JSON.stringify(results, null, 2));
console.log(`Full raw results saved to ${file}`);
