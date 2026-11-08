// Renders the React <Report> component to a standalone HTML file for the
// command-line tool. The website renders the very same component, so the
// two can never drift apart.

import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Report } from "@/components/report/Report";
import type { ScanReport } from "./runScan";

const css = ["base.css", "report.css"]
  .map((f) => readFileSync(path.join(process.cwd(), "src", "styles", f), "utf8"))
  .join("\n");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function reportHtml(r: ScanReport): string {
  const body = renderToStaticMarkup(createElement(Report, { report: r }));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accessibility report: ${esc(r.pageTitle || r.finalUrl)}</title>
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
