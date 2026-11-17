// The REAL build (the one people install) has no host permissions: it may
// read a page only after the person clicks its icon. Without that click,
// "Check this page" must refuse and explain, not fail silently.

import { afterAll, beforeAll, expect, it } from "vitest";
import { chromium, type BrowserContext } from "playwright";
import { createServer, type Server } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const EXT = path.resolve(__dirname, "../.output/chrome-mv3");
let server: Server;
let context: BrowserContext;
let profile = "";
let base = "";

beforeAll(async () => {
  const manifest = JSON.parse(await readFile(path.join(EXT, "manifest.json"), "utf8"));
  expect(manifest.host_permissions).toBeUndefined(); // never ship a test build
  expect(manifest.permissions).toEqual(["activeTab", "scripting", "sidePanel", "storage"]);
  server = createServer((_q, r) => r.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>x</title><img src=a.png>"));
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  profile = await mkdtemp(path.join(tmpdir(), "ca-perm-"));
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
});

afterAll(async () => {
  await context?.close();
  server?.close();
  if (profile) await rm(profile, { recursive: true, force: true });
});

it("won't read a page until the icon is clicked, and says why", async () => {
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  for (const p of context.pages()) await p.close();
  const site = await context.newPage();
  await site.goto(base);
  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${new URL(worker.url()).host}/sidepanel.html`);
  // Point the panel at the site's tab, as if it had been opened from Chrome's side panel menu (no icon click).
  const tabId = await worker.evaluate(async () => (await chrome.tabs.query({})).find((t) => t.url?.startsWith("http"))?.id);
  expect(tabId).toBeUndefined(); // without permission we can't even see the tab's address
  await worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    const site = tabs.find((t) => !t.active) ?? tabs[0];
    await chrome.storage.session.set({ scanRequest: { tabId: site!.id, windowId: site!.windowId, at: Date.now() } });
  });
  await expect.poll(() => panel.locator(".notice").first().innerText().catch(() => "")).toMatch(/click the Check Accessibility icon/i);
  expect(await site.locator("#__checkaccessibility-highlight").count()).toBe(0);
});
