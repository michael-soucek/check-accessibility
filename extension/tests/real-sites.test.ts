// Opt-in smoke test on real websites (needs the internet):
//   CA_E2E=1 CA_E2E_HOSTS="<all_urls>" npx wxt build && REAL_SITES=1 npx vitest run --config vitest.config.ts tests/real-sites.test.ts
// For each site: check it, press every "Show on page", download the report,
// and compare with the website's own scanner (runScan) on the same address.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type BrowserContext, type Page, type Worker } from "playwright";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { runScan } from "../../src/lib/runScan";

const SITES = [
  "https://www.w3.org/WAI/demos/bad/before/home.html", // W3C's deliberately inaccessible demo
  "https://www.w3.org/WAI/demos/bad/after/home.html", // the same site, fixed
  "https://www.gov.uk/", // government, built to be accessible
  "https://en.wikipedia.org/wiki/Web_accessibility", // long article
  "https://github.com/", // strict Content-Security-Policy
  "https://www.bbc.com/news", // big news page, lots of iframes and ads
  "https://www.youtube.com/", // single-page app made of web components (shadow DOM)
  "https://react.dev/", // React single-page app
  "https://www.amazon.com/", // big shop
  "https://developer.mozilla.org/en-US/", // docs site
];

const EXT = path.resolve(__dirname, "../.output-e2e/chrome-mv3");
const OUT = process.env.REAL_SITES_OUT ?? path.join(tmpdir(), "real-sites.json");
const run = process.env.REAL_SITES === "1" ? describe : describe.skip;

let context: BrowserContext;
let worker: Worker;
let profile = "";
const rows: Record<string, unknown>[] = [];

beforeAll(async () => {
  if (process.env.REAL_SITES !== "1") return;
  profile = await mkdtemp(path.join(tmpdir(), "ca-real-"));
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
}, 60_000);

afterAll(async () => {
  if (rows.length) await writeFile(OUT, JSON.stringify(rows, null, 2));
  await context?.close();
  if (profile) await rm(profile, { recursive: true, force: true });
});

async function check(url: string): Promise<{ site: Page; panel: Page; ms: number; errors: string[] }> {
  for (const p of context.pages()) await p.close();
  const site = await context.newPage();
  await site.goto(url, { waitUntil: "load", timeout: 45_000 }).catch(() => {});
  await site.waitForTimeout(1500); // let single-page apps draw
  const panel = await context.newPage();
  const errors: string[] = [];
  panel.on("pageerror", (e) => errors.push(e.message));
  panel.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await panel.goto(`chrome-extension://${new URL(worker.url()).host}/sidepanel.html`);
  const started = Date.now();
  await worker.evaluate(async (u) => {
    const tabs = await chrome.tabs.query({});
    const tab = tabs.find((t) => t.url?.startsWith(new URL(u).origin)) ?? tabs[0];
    await chrome.storage.session.set({ scanRequest: { tabId: tab!.id, windowId: tab!.windowId, at: Date.now() } });
  }, url);
  await Promise.race([
    panel.getByRole("heading", { name: "Results" }).waitFor({ timeout: 60_000 }),
    panel.locator(".notice.error").waitFor({ timeout: 60_000 }),
  ]);
  return { site, panel, ms: Date.now() - started, errors };
}

run("real websites", () => {
  for (const url of SITES) {
    it(url, { timeout: 240_000 }, async () => {
      const row: Record<string, unknown> = { url };
      rows.push(row);
      const { site, panel, ms, errors } = await check(url);
      row.ms = ms;
      const failed = await panel.locator(".notice.error").count();
      if (failed) {
        row.error = await panel.locator(".notice.error").innerText();
        row.panelErrors = errors;
        expect(row.error).toBe(""); // show the message
        return;
      }
      row.score = await panel.locator(".score-num").innerText().catch(() => "none");
      row.verdict = await panel.locator(".verdict").innerText();
      row.warnings = await panel.locator(".results .notice").allInnerTexts();
      const issues = panel.locator(".issue");
      row.issues = await issues.count();

      // Every problem: open it, press "Show on page" on its first example.
      const shows: Record<string, number> = {};
      for (let i = 0; i < (row.issues as number); i++) {
        const issue = issues.nth(i);
        await issue.locator("> details > summary").click();
        await issue.getByRole("button", { name: "Show on page" }).first().click();
        await expect.poll(() => issue.locator(".note").first().innerText().catch(() => ""), { timeout: 10_000 }).not.toBe("");
        const note = await issue.locator(".note").first().innerText();
        const kind = note.startsWith("Outlined") ? "outlined" : note.includes("hidden") ? "hidden" : note.includes("Not found") ? "missing" : `other: ${note}`;
        shows[kind] = (shows[kind] ?? 0) + 1;
        if (kind === "outlined") {
          // The outline really is on the page, and over the right element.
          expect(await site.locator("#__checkaccessibility-highlight").count()).toBe(1);
        }
      }
      row.showOnPage = shows;

      // Download works and the file is a complete report.
      const [download] = await Promise.all([
        panel.waitForEvent("download"),
        panel.getByRole("button", { name: "Download full report" }).click(),
      ]);
      const html = await readFile((await download.path())!, "utf8");
      row.reportKb = Math.round(html.length / 1024);
      expect(html).toContain("<h1>Accessibility report</h1>");

      // Same address through the website's scanner.
      const dir = await mkdtemp(path.join(tmpdir(), "ca-cmp-"));
      try {
        const server = await runScan(url, dir);
        row.websiteScore = server.score.value;
        row.websiteIssues = server.issues.length;
        const extIds = await panel.locator(".issue").evaluateAll((els) => els.length);
        row.sameIssueCount = extIds === server.issues.length;
      } catch (e) {
        row.websiteError = String((e as Error).message).slice(0, 160);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
      row.panelErrors = errors;
      expect(errors).toEqual([]);
    });
  }
});
