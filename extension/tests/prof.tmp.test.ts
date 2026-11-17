import { it } from "vitest";
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { scanPage } from "../lib/inPage";
import { buildFindings, ruleIdsFor } from "../../src/lib/axeReport";
it("prof", async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(`<!doctype html><html lang="en"><head><title>Big</title></head><body><main><h1>Big</h1>${'<img src="x.png">'.repeat(3000)}${'<input>'.repeat(1500)}</main></body></html>`);
  await p.evaluate(await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8"));
  const opts = { version: "2.2", level: "AA", bestPractice: false } as const;
  const ids = ruleIdsFor(opts);
  const per: Record<string, number> = {};
  for (const id of ids) { const t0 = Date.now(); await p.evaluate(async (id) => { await (window as any).axe.run(document, { runOnly: { type: "rule", values: [id] }, iframes: false }); }, id); per[id] = Date.now() - t0; }
  const slow = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 6);
  let t = Date.now();
  await p.evaluate(async (ids) => { await (window as any).axe.run(document, { runOnly: { type: "rule", values: ids }, iframes: false }); }, ids);
  const axeMs = Date.now() - t; t = Date.now();
  const res: any = await p.evaluate(`(${scanPage.toString()})(${JSON.stringify(ids)})`);
  const scanMs = Date.now() - t; t = Date.now();
  const f = buildFindings(res.run, opts, res.ruleImpact, (_a, _b, _c, s) => ({ location: res.locations[s] ?? null, screenshot: null }));
  const buildMs = Date.now() - t;
  const size = JSON.stringify(f).length;
  await writeFile("/private/tmp/claude-501/-Users-michaelsoucek/5276eda6-4f69-499e-bc16-06faf3098bf5/scratchpad/prof.txt", JSON.stringify({ slow, axeMs, scanMs, buildMs, sizeKB: Math.round(size / 1024) }));
  await b.close();
}, 120000);
