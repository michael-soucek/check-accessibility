// Makes the test PDFs: `node test/fixtures/make-pdfs.mjs`. The files are
// committed, so tests don't need a browser. Each one exercises known checks:
//
// good.pdf     Chrome, tagged: title, language, headings, image alt, table headers.
// untagged.pdf the same page printed WITHOUT tags.
// partial.pdf  Chrome, tagged, but: no title, no language, image without alt,
//              table without header cells, heading levels 1 -> 3.
// form.pdf     pdf-lib: two text fields, one with a tooltip (name), one without.
// form-xfa.pdf the same form plus an (empty) Adobe XFA layer.
// scanned.pdf  pdf-lib: a page with only a drawn shape, no text (like a scan).
import { chromium } from "playwright";
import { PDFDocument, PDFName, PDFString, rgb } from "pdf-lib";
import { writeFile } from "node:fs/promises";

const dir = "test/fixtures/";
const img =
  "data:image/svg+xml," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="teal"/></svg>');

const good = `<!doctype html><html lang="en"><head><title>Annual Report 2026</title></head><body>
<h1>Annual report</h1><p>Some text about the year.</p>
<img src="${img}" alt="Sales chart rising">
<h2>Numbers</h2><table><tr><th>Year</th><th>Sales</th></tr><tr><td>2026</td><td>10</td></tr></table>
</body></html>`;

const partial = `<!doctype html><html><head></head><body>
<h1>Annual report</h1><p>Some text about the year.</p>
<h3>Sales</h3><img src="${img}">
<table><caption>Sales by year</caption><tr><td>Year</td><td>Sales</td></tr><tr><td>2026</td><td>10</td></tr></table>
</body></html>`;

const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(good);
await p.pdf({ path: dir + "good.pdf", tagged: true, outline: true });
await p.pdf({ path: dir + "untagged.pdf", tagged: false });
await p.setContent(partial);
await p.pdf({ path: dir + "partial.pdf", tagged: true });
await b.close();

const form = await PDFDocument.create();
form.setTitle("Application form", { showInWindowTitleBar: true });
form.setLanguage("en");
const page = form.addPage([400, 300]);
page.drawText("Name and email", { x: 40, y: 250, size: 14 });
const f = form.getForm();
const named = f.createTextField("name");
named.addToPage(page, { x: 40, y: 190, width: 200, height: 24 });
named.acroField.dict.set(PDFName.of("TU"), PDFString.of("Full name"));
f.createTextField("Text2").addToPage(page, { x: 40, y: 140, width: 200, height: 24 });
await writeFile(dir + "form.pdf", await form.save());
f.acroForm.dict.set(PDFName.of("XFA"), form.context.obj([]));
await writeFile(dir + "form-xfa.pdf", await form.save({ updateFieldAppearances: false })); // or pdf-lib strips XFA

const scan = await PDFDocument.create();
scan.setTitle("Scanned letter", { showInWindowTitleBar: true });
scan.addPage([400, 300]).drawRectangle({ x: 40, y: 40, width: 300, height: 200, color: rgb(0.8, 0.8, 0.8) });
await writeFile(dir + "scanned.pdf", await scan.save());

console.log("made good, untagged, partial, form, form-xfa, scanned");
