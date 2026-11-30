# Check Accessibility

**Live: [checkaccessibility.org](https://checkaccessibility.org)**: a free WCAG accessibility checker for websites and PDFs.

Paste a URL and it loads the page in a real browser, runs [axe-core](https://github.com/dequelabs/axe-core), and explains
every problem: where it is on the page, which WCAG success criterion it breaks, and how to fix it. PDFs are checked
entirely in your browser and never uploaded.

It is deliberately honest about its limits. Automated tools can only test part of WCAG, so the report never says a page
"conforms". It marks each criterion as failed, needs review, passed by automated checks, or manual-only, and it comes
with a checklist for the parts a person has to test.

## What it does

| Feature | How |
|---|---|
| Page scan | Playwright opens the page, axe-core finds issues, and each finding is mapped to its WCAG 2.0 / 2.1 / 2.2 success criterion and level (A, AA, AAA) using the W3C's own data |
| Fix guidance | Screenshot plus the exact element for every issue, and a full fix guide for 72 rules |
| Score | A documented 0–100 score weighted by severity, with "biggest wins" first ([methodology](https://checkaccessibility.org/methodology)) |
| Site scan | Samples up to 10 pages per site from robots.txt and the sitemap, grouped by page template |
| PDF check | pdf.js and pdf-lib in the browser: tags, title, language, alt text, form field labels |
| Manual checklist | Plain-language steps for every WCAG success criterion, saved per scan, exportable as CSV |
| Accounts | Email sign-in links (no passwords), plus Google and GitHub sign-in, with scan history |
| Browser extension | Scans the page you are on, including pages behind a login, without sending it anywhere |

## How it is built

- **Next.js 16 + React 19 + TypeScript** for the site; the command-line scanner renders the same React report.
- **Job queue in SQLite** (`node:sqlite`): scans run in a separate worker slot with timeouts, retries after a crash,
  and a fair queue so one large site scan can't block single-page scans.
- **Security**: every URL, redirect, and sub-request the browser makes is checked against private and internal
  network ranges (SSRF protection); per-IP rate limits; the app container can only reach the public internet
  through an egress firewall.
- **Hosting**: one Docker container on a free-tier ARM server behind Caddy (automatic HTTPS).
- **Tests**: Vitest unit tests, plus end-to-end tests for the browser extension in Chromium.

Every significant choice, the alternative I considered, and why I picked it is written down in
[DECISIONS.md](DECISIONS.md).

## Run it locally

```bash
npm install
npx playwright install chromium

# scan one page from the command line (WCAG 2.2 AA by default)
npm run scan -- https://example.com
npm run scan -- https://example.com --version 2.1 --level AA

# check a PDF
npm run pdf -- path/to/file.pdf

# run the website on http://localhost:3600
npm run dev

npm test
```

## Project layout

```
src/app/         Next.js pages and API routes
src/components/  Report, scan form, checklist, PDF checker UI
src/lib/         Scanning, WCAG mapping, scoring, PDF checks
src/server/      Job queue, database, auth, rate limits, SSRF guard
src/data/        WCAG criteria (from W3C), fix guides, manual test steps
extension/       Chrome extension (WXT + React)
deploy/          Server setup, firewall, deploy scripts
```

## Author

Built by [Michael Soucek](https://michael-soucek-portfolio.vercel.app), a software engineer who works on
accessibility in healthcare apps.
