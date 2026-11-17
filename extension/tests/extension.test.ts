// End to end: the real built extension, loaded into Chromium.
// Run with: npm run test:e2e (builds the test variant first).

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type BrowserContext, type Page, type Worker } from "playwright";
import { createServer, type Server } from "node:http";
import { readFile, rm, mkdtemp } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const EXT = path.resolve(__dirname, "../.output-e2e/chrome-mv3");
const FIXTURE = path.resolve(__dirname, "../../test/fixtures/bad-page.html");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

let server: Server;
let base = "";
let context: BrowserContext;
let worker: Worker;
let profile = "";

beforeAll(async () => {
  const html = await readFile(FIXTURE);
  server = createServer((_req, res) => res.writeHead(200, { "content-type": "text/html" }).end(html));
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

  profile = await mkdtemp(path.join(tmpdir(), "ca-ext-"));
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium", // the full browser: extensions don't load in the stripped-down headless shell
    headless: true,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
});

afterAll(async () => {
  await context?.close();
  server?.close();
  if (profile) await rm(profile, { recursive: true, force: true });
});

const extensionId = () => new URL(worker.url()).host;

/** Opens the panel and asks it to check the test page, like clicking the icon does. */
async function checkTestPage(): Promise<{ site: Page; panel: Page }> {
  // One panel at a time, like one browser window: close pages from earlier tests.
  for (const p of context.pages()) await p.close();
  const site = await context.newPage();
  await site.goto(`${base}/bad-page.html`);
  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${extensionId()}/sidepanel.html`);
  await worker.evaluate(async (url) => {
    const [tab] = await chrome.tabs.query({ url: `${url}/*` });
    await chrome.storage.session.set({ scanRequest: { tabId: tab!.id, windowId: tab!.windowId, at: Date.now() } });
  }, base);
  await panel.getByRole("heading", { name: "Results" }).waitFor();
  return { site, panel };
}

async function axeViolations(page: Page) {
  // The panel's security policy blocks added <script> tags (good!), so run
  // axe's source through the DevTools protocol instead.
  await page.evaluate(await readFile(AXE, "utf8"));
  return page.evaluate(async () => {
    const r = await (window as any).axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });
    return r.violations.map((v: { id: string; nodes: { target: unknown }[] }) => `${v.id}: ${JSON.stringify(v.nodes.map((n) => n.target))}`);
  });
}

describe("the extension", () => {
  it("checks a page and lists the planted problems", async () => {
    const { panel } = await checkTestPage();
    const body = await panel.locator("body").innerText();
    expect(body).toContain("Images must have alternative text");
    expect(body).toContain("Form elements must have labels");
    expect(body).toMatch(/Automated score/);
    expect(await panel.locator(".score-num").innerText()).toMatch(/^\d+$/);
    // Focus moved to the results, for keyboard and screen-reader users.
    expect(await panel.evaluate(() => document.activeElement?.id)).toBe("results-h");
  });

  it("outlines a problem on the page", async () => {
    const { site, panel } = await checkTestPage();
    const issue = panel.locator(".issue", { hasText: "Images must have alternative text" });
    await issue.locator("summary").first().click();
    await issue.getByRole("button", { name: "Show on page" }).first().click();
    await expect.poll(() => site.locator("#__checkaccessibility-highlight").count()).toBe(1);
    expect(await issue.locator(".note").innerText()).toContain("Outlined on the page");
  });

  it("finds the field inside shadow DOM", async () => {
    const { site, panel } = await checkTestPage();
    const issue = panel.locator(".issue", { hasText: "Form elements must have labels" });
    await issue.locator("summary").first().click();
    const shadowItem = issue.locator(".instance", { hasText: "#host >>> input" });
    await shadowItem.getByRole("button", { name: "Show on page" }).click();
    await expect.poll(() => site.locator("#__checkaccessibility-highlight").count()).toBe(1);
  });

  it("downloads the full report as one HTML file", async () => {
    const { panel } = await checkTestPage();
    const [download] = await Promise.all([
      panel.waitForEvent("download"),
      panel.getByRole("button", { name: "Download full report" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^accessibility-report-127\.0\.0\.1-\d{4}-\d{2}-\d{2}\.html$/);
    const html = await readFile((await download.path())!, "utf8");
    expect(html).toContain("<h1>Accessibility report</h1>");
    expect(html).toContain("image-alt");
  });

  it("explains when it may not read a page", async () => {
    for (const p of context.pages()) await p.close();
    const panel = await context.newPage();
    await panel.goto(`chrome-extension://${extensionId()}/sidepanel.html`);
    // The panel's own tab is an extension page: Chrome forbids scripting it.
    await panel.getByRole("button", { name: "Check this page" }).click();
    await expect.poll(() => panel.locator(".notice").first().innerText()).toMatch(/doesn't let extensions read|click the Check Accessibility icon/i);
  });

  it("the side panel itself passes its own WCAG 2.2 AA checks, in light and dark mode", async () => {
    const { panel } = await checkTestPage();
    // Open every problem so hidden content gets checked too.
    for (const s of await panel.locator(".issue > details > summary").all()) await s.click();
    for (const scheme of ["light", "dark"] as const) {
      await panel.emulateMedia({ colorScheme: scheme });
      expect(await axeViolations(panel), scheme).toEqual([]);
    }
  });
});
