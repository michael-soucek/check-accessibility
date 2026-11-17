// "Download full report": the SAME report the website shows, rendered to one
// standalone HTML file (styles included), so it can be emailed or attached to
// a ticket. Built entirely in the browser; nothing is uploaded.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Report } from "@/components/report/Report";
import type { ScanReport } from "@/lib/runScan";
import baseCss from "@/styles/base.css?raw";
import reportCss from "@/styles/report.css?raw";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function reportHtml(r: ScanReport): string {
  const body = renderToStaticMarkup(createElement(Report, { report: r }));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(`Accessibility report: ${r.pageTitle || r.finalUrl}`)}</title>
<style>
${baseCss}
${reportCss}
.page { max-width: 960px; margin: 0 auto; padding: 24px 16px; }
</style>
</head>
<body>
<a class="skip" href="#main">Skip to results</a>
<main id="main" class="page">
<p class="muted">Checked with the Check Accessibility browser extension, in the browser that had the page open. Nothing was uploaded.</p>
${body}
</main>
</body>
</html>`;
}

export function fileName(r: ScanReport): string {
  let host = "page";
  try {
    host = new URL(r.finalUrl).hostname.replace(/^www\./, "") || "page";
  } catch {
    // keep "page"
  }
  return `accessibility-report-${host}-${r.scannedAt.slice(0, 10)}.html`;
}

export function downloadReport(r: ScanReport) {
  const url = URL.createObjectURL(new Blob([reportHtml(r)], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName(r);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
