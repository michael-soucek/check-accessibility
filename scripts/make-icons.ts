// Builds the favicon, Apple touch icon and share card from src/app/icon.svg,
// using the Chromium that Playwright already installs. Run: npx tsx scripts/make-icons.ts
// The outputs are committed; run this again only if the icon or the card changes.

import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const APP = path.resolve(import.meta.dirname, "../src/app");

// An .ico file is a small header plus a directory of images; modern browsers accept PNG images inside.
function ico(pngs: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach((p, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(p.size >= 256 ? 0 : p.size, e);
    header.writeUInt8(p.size >= 256 ? 0 : p.size, e + 1);
    header.writeUInt16LE(1, e + 4); // colour planes
    header.writeUInt16LE(32, e + 6); // bits per pixel
    header.writeUInt32LE(p.data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += p.data.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.data)]);
}

const svg = await readFile(path.join(APP, "icon.svg"), "utf8");
const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(html: string, width: number, height: number, transparent = true) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<!doctype html><html><body style="margin:0">${html}</body></html>`);
  return page.screenshot({ omitBackground: transparent, clip: { x: 0, y: 0, width, height } });
}
const icon = (size: number) => shot(svg.replace("<svg ", `<svg width="${size}" height="${size}" style="display:block" `), size, size);

const sizes = [16, 32, 48];
await writeFile(path.join(APP, "favicon.ico"), ico(await Promise.all(sizes.map(async (size) => ({ size, data: await icon(size) })))));

// Apple touch icons get no transparency (iOS would fill it with black): full square, iOS rounds the corners.
const square = svg.replace('rx="14"', 'rx="0"');
await writeFile(
  path.join(APP, "apple-icon.png"),
  await shot(square.replace("<svg ", '<svg width="180" height="180" style="display:block" '), 180, 180, false),
);

// The share card shown when a link is posted on social media or in chat apps. 1200 x 630.
const card = `
<div style="width:1200px;height:630px;box-sizing:border-box;padding:80px 90px;background:#ffffff;color:#1a1a1a;
  font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;justify-content:space-between;
  border-top:24px solid #1a1a1a">
  <div style="display:flex;align-items:center;gap:28px">
    ${svg.replace("<svg ", '<svg width="96" height="96" ')}
    <span style="font-size:44px;font-weight:700">Accessibility Checker</span>
  </div>
  <div>
    <div style="font-size:76px;font-weight:800;line-height:1.05;letter-spacing:-1px">Free WCAG checker for<br>websites and PDFs</div>
    <div style="font-size:34px;color:#4a4a4a;margin-top:28px">See where each problem is and how to fix it. No sign-up.</div>
  </div>
  <div style="font-size:30px;font-weight:600;color:#0a4cb5">checkaccessibility.org</div>
</div>`;
const og = await shot(card, 1200, 630, false);
await writeFile(path.join(APP, "opengraph-image.png"), og);
await writeFile(path.join(APP, "twitter-image.png"), og);
const alt = "Accessibility Checker: free WCAG checker for websites and PDFs. See where each problem is and how to fix it.";
await writeFile(path.join(APP, "opengraph-image.alt.txt"), alt);
await writeFile(path.join(APP, "twitter-image.alt.txt"), alt);

await browser.close();
console.log("Wrote favicon.ico, apple-icon.png, opengraph-image.png, twitter-image.png");
