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
  // A huge page: 3,000 images without alt text and 1,500 unlabelled fields.
  const big = `<!doctype html><html lang="en"><head><title>Big page</title></head><body><main><h1>Big</h1>${'<img src="x.png">'.repeat(3000)}${'<input>'.repeat(1500)}</main></body></html>`;
  // A clean page, to check a perfect result.
  const good = `<!doctype html><html lang="en"><head><title>Good page</title></head><body><main><h1>Hello</h1><p>All fine here.</p></main></body></html>`;
  server = createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(req.url?.startsWith("/big") ? big : req.url?.startsWith("/good") ? good : html);
  });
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

/** Like clicking the icon on `site`: leave a check request for its tab. */
async function clickIcon(site: Page) {
  await worker.evaluate(async (url) => {
    const [tab] = await chrome.tabs.query({ url });
    await chrome.storage.session.set({ scanRequest: { tabId: tab!.id, windowId: tab!.windowId, at: Date.now() } });
  }, site.url());
}

/** Opens the panel and asks it to check the test page, like clicking the icon does. */
async function checkTestPage(pagePath = "/bad-page.html"): Promise<{ site: Page; panel: Page }> {
  // One panel at a time, like one browser window: close pages from earlier tests.
  for (const p of context.pages()) await p.close();
  const site = await context.newPage();
  await site.goto(`${base}${pagePath}`);
  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${extensionId()}/sidepanel.html`);
  await clickIcon(site);
  await panel.getByRole("heading", { name: "Results" }).waitFor({ timeout: 60_000 });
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
    await expect.poll(() => shadowItem.locator(".note").innerText()).toContain("Outlined on the page");
    expect(await site.locator("#__checkaccessibility-highlight").count()).toBe(1);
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
    // Chrome's own pages (settings, new tab, the Web Store) are off limits to every extension.
    const chromePage = await context.newPage();
    await chromePage.goto("chrome://version");
    const panel = await context.newPage();
    await panel.goto(`chrome-extension://${extensionId()}/sidepanel.html`);
    await worker.evaluate(async () => {
      // We can't even see the address of Chrome's own pages: it's the tab whose address is hidden from us.
      const tab = (await chrome.tabs.query({})).find((t) => !t.url);
      await chrome.storage.session.set({ scanRequest: { tabId: tab!.id, windowId: tab!.windowId, at: Date.now() } });
    });
    await expect.poll(() => panel.locator(".notice").first().innerText()).toMatch(/doesn't let extensions read its own pages/);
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

  it("marks the result out of date when the page reloads", async () => {
    const { site, panel } = await checkTestPage();
    await site.reload();
    await expect.poll(() => panel.locator(".notice").first().innerText()).toContain("reloaded or changed since it was checked");
  });

  it("keeps a separate result for each tab", async () => {
    const { site: bad, panel } = await checkTestPage();
    const good = await context.newPage();
    await good.goto(`${base}/good.html`);
    await clickIcon(good);
    await expect.poll(() => panel.locator(".page-name strong").innerText()).toBe("Good page");
    expect(await panel.locator(".score-num").innerText()).toBe("100");
    expect(await panel.locator(".good").innerText()).toContain("No automated WCAG failures");
    // Switch back: the first tab's result comes back without checking again.
    await bad.bringToFront();
    await expect.poll(() => panel.locator(".page-name strong").innerText()).toBe("Test page with known accessibility problems");
  });

  it("applies new settings when checked again", async () => {
    const { panel } = await checkTestPage();
    const before = await panel.locator(".issue").count();
    await panel.locator(".settings > summary").click();
    await panel.getByLabel("Level").selectOption("AAA");
    await panel.getByLabel(/best-practice/).check();
    await expect.poll(() => panel.locator(".notice").first().innerText()).toContain("Your settings changed");
    await panel.getByRole("button", { name: "Check again" }).click();
    await expect.poll(() => panel.locator(".page-name .small").innerText()).toContain("Level AAA");
    expect(await panel.locator(".issue").count()).toBeGreaterThan(before);
    expect(await panel.locator("body").innerText()).toContain("Best-practice suggestions");
    // Settings are remembered for next time.
    const saved = await panel.evaluate(() => chrome.storage.local.get("options"));
    expect(saved.options).toEqual({ version: "2.2", level: "AAA", bestPractice: true });
    await panel.evaluate(() => chrome.storage.local.clear());
  });

  it("copes with a huge page", { timeout: 120_000 }, async () => {
    // 1,500 form fields: axe's target-size rule alone takes ~20 s here (it
    // compares every pair). The panel says so after 5 s instead of looking stuck.
    for (const p of context.pages()) await p.close();
    const site = await context.newPage();
    await site.goto(`${base}/big.html`);
    const panel = await context.newPage();
    await panel.goto(`chrome-extension://${extensionId()}/sidepanel.html`);
    await clickIcon(site);
    await expect.poll(() => panel.locator(".checking").innerText(), { timeout: 15_000 }).toContain("This page is big");
    await panel.getByRole("heading", { name: "Results" }).waitFor({ timeout: 90_000 });
    const images = panel.locator(".issue", { hasText: "Images must have alternative text" });
    await expect.poll(() => images.innerText()).toContain("3000 elements");
    await images.locator("> details > summary").click();
    // Only a few examples at first, so the panel stays fast; the rest on request.
    expect(await images.locator(".instance").count()).toBe(8);
    await images.getByRole("button", { name: "Show all 3000" }).click();
    expect(await images.locator(".instance").count()).toBe(3000);
  });

  it("works with the keyboard alone", async () => {
    const { panel } = await checkTestPage();
    // After the check, focus is on the results heading. Tab moves on through the controls.
    const seen: string[] = [];
    for (let i = 0; i < 12; i++) {
      await panel.keyboard.press("Tab");
      seen.push(await panel.evaluate(() => (document.activeElement?.textContent || "").trim().slice(0, 40)));
    }
    expect(seen).toContain("Download full report");
    expect(seen.some((t) => t.startsWith("Form elements must have labels"))).toBe(true);
    // Enter opens a problem; its "Show on page" button is next in order.
    await panel.locator(".issue > details > summary").first().focus();
    await panel.keyboard.press("Enter");
    expect(await panel.locator(".issue > details").first().getAttribute("open")).not.toBeNull();
  });
});
