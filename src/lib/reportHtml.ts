// Renders the React <Report> component to a standalone HTML file for the
// command-line tool. The website renders the very same component, so the
// two can never drift apart.

import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Report } from "@/components/report/Report";
import { PdfReport } from "@/components/report/PdfReport";
import type { PdfReport as PdfReportData } from "./pdf/checkPdf";
import type { ScanReport } from "./runScan";

const css = ["base.css", "report.css"]
  .map((f) => readFileSync(path.join(process.cwd(), "src", "styles", f), "utf8"))
  .join("\n");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
${css}
.page { max-width: 960px; margin: 0 auto; padding: 24px 16px; }
</style>
</head>
<body>
<a class="skip" href="#main">Skip to results</a>
<main id="main" class="page">${body}</main>
</body>
</html>`;
}

export function reportHtml(r: ScanReport): string {
  return page(`Accessibility report: ${r.pageTitle || r.finalUrl}`, renderToStaticMarkup(createElement(Report, { report: r })));
}

export function pdfReportHtml(r: PdfReportData): string {
  const body = renderToStaticMarkup(createElement(PdfReport, { report: r })).replace(
    "in your browser: the file was not uploaded",
    "on this computer",
  );
  return page(`PDF accessibility report: ${r.fileName}`, body);
}
