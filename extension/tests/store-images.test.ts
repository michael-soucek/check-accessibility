// Makes the Chrome Web Store images from the REAL extension (opt-in):
//   CA_E2E=1 CA_E2E_HOSTS="<all_urls>" npx wxt build && STORE_IMAGES=1 npx vitest run --config vitest.config.ts tests/store-images.test.ts
// Output: store/images/*.png. The page shown is our own made-up bakery
// (store/demo-shop.html), so no real company's site appears in the listing.

import { afterAll, beforeAll, describe, it } from "vitest";
import { chromium, type BrowserContext, type Page, type Worker } from "playwright";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const EXT = path.resolve(__dirname, "../.output-e2e/chrome-mv3");
const STORE = path.resolve(__dirname, "../store");
const OUT = path.join(STORE, "images");
const run = process.env.STORE_IMAGES === "1" ? describe : describe.skip;
const W = 1280, H = 800, PANEL = 400;

let context: BrowserContext, worker: Worker, profile = "", base = "";

beforeAll(async () => {
  if (process.env.STORE_IMAGES !== "1") return;
  await mkdir(OUT, { recursive: true });
  const html = await readFile(path.join(STORE, "demo-shop.html"));
  // Served under a reserved ".example" address (never a real business),
  // so the panel shows a believable URL instead of 127.0.0.1.
  base = "https://www.juniperandrye.example";
  profile = await mkdtemp(path.join(tmpdir(), "ca-store-"));
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    deviceScaleFactor: 1,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  await context.route(`${base}/**`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: html.toString() }));
}, 60_000);

afterAll(async () => {
  await context?.close();
  if (profile) await rm(profile, { recursive: true, force: true });
});

async function setup(scheme: "light" | "dark") {
  for (const p of context.pages()) await p.close();
  const site = await context.newPage();
  await site.setViewportSize({ width: W - PANEL, height: H });
  await site.goto(`${base}/`);
  const panel = await context.newPage();
  await panel.setViewportSize({ width: PANEL, height: H });
  await panel.emulateMedia({ colorScheme: scheme });
  await panel.goto(`chrome-extension://${new URL(worker.url()).host}/sidepanel.html`);
  await worker.evaluate(async (u) => {
    const [tab] = await chrome.tabs.query({ url: `${u}/*` });
    await chrome.storage.session.set({ scanRequest: { tabId: tab!.id, windowId: tab!.windowId, at: Date.now() } });
  }, base);
  await panel.getByRole("heading", { name: "Results" }).waitFor();
  await panel.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  return { site, panel };
}

/** Page on the left, side panel on the right, like Chrome shows them. */
async function compose(name: string, site: Page, panel: Page, scheme: "light" | "dark") {
  const left = (await site.screenshot()).toString("base64");
  const right = (await panel.screenshot()).toString("base64");
  const page = await context.newPage();
  await page.setViewportSize({ width: W, height: H });
  const edge = scheme === "dark" ? "#3a3b3e" : "#d6d6d6";
  await page.setContent(`<style>body{margin:0;display:flex}img{display:block}</style>
    <img src="data:image/png;base64,${left}" width="${W - PANEL}" height="${H}">
    <img src="data:image/png;base64,${right}" width="${PANEL - 1}" height="${H}" style="border-left:1px solid ${edge}">`);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  await page.close();
}

async function showOnPage(panel: Page, site: Page, issueText: string) {
  const issue = panel.locator(".issue", { hasText: issueText });
  await issue.locator("> details > summary").click();
  await issue.getByRole("button", { name: "Show on page" }).first().click();
  await site.locator("#__checkaccessibility-highlight").waitFor({ state: "attached" });
  await site.waitForTimeout(600); // smooth scroll settles
  return issue;
}

run("store images", () => {
  it("1: results and an outlined problem", { timeout: 60_000 }, async () => {
    const { site, panel } = await setup("light");
    await showOnPage(panel, site, "Images must have alternative text");
    await panel.evaluate(() => window.scrollTo(0, 0));
    await compose("1-results", site, panel, "light");
  });

  it("2: how to fix it, with a passing colour", { timeout: 60_000 }, async () => {
    const { site, panel } = await setup("light");
    const issue = await showOnPage(panel, site, "Elements must meet minimum color contrast");
    await issue.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await compose("2-fix", site, panel, "light");
  });

  it("3: dark mode", { timeout: 60_000 }, async () => {
    const { site, panel } = await setup("dark");
    await showOnPage(panel, site, "Buttons must have discernible text");
    await panel.evaluate(() => window.scrollTo(0, 260));
    await compose("3-dark", site, panel, "dark");
  });

  it("promo tiles", async () => {
    const tile = async (name: string, w: number, h: number, big: boolean) => {
      const page = await context.newPage();
      await page.setViewportSize({ width: w, height: h });
      await page.setContent(`<style>
        body{margin:0;width:${w}px;height:${h}px;background:#1a1a1a;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
          display:flex;align-items:center;gap:${big ? 48 : 22}px;padding:0 ${big ? 90 : 34}px;box-sizing:border-box}
        h1{margin:0;font-size:${big ? 64 : 30}px;line-height:1.05;letter-spacing:-.5px}
        p{margin:${big ? 18 : 10}px 0 0;font-size:${big ? 26 : 15}px;line-height:1.35;color:#d9d9d9}
      </style>
      <svg width="${big ? 170 : 84}" height="${big ? 170 : 84}" viewBox="0 0 64 64" style="flex:none"><rect width="64" height="64" rx="14" fill="#fff"/><path d="M17 33.5 27.5 44 47 22" fill="none" stroke="#1a1a1a" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <div><h1>Check Accessibility</h1><p>WCAG checks for the page you’re on.${big ? "<br>Shows each problem and how to fix it." : ""}</p></div>`);
      await page.screenshot({ path: path.join(OUT, `${name}.png`) });
      await page.close();
    };
    await tile("promo-small-440x280", 440, 280, false);
    await tile("promo-marquee-1400x560", 1400, 560, true);
  });
});
