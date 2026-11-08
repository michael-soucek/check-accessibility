# Decision log

Each entry: what we chose, what else we could have done, and why.

## Step 1: Scan a single page from the command line

**Built:** `src/scan.ts`. Opens a URL in headless Chromium, runs axe-core with the WCAG 2.2 A/AA
rule tags, and prints failures grouped by impact. The raw JSON is saved to `output/`.

**Decisions**

- **axe-core as the rules engine, not our own rules.** axe is open source (Deque), is used by
  Lighthouse and many commercial tools, and is designed for almost no false positives. Writing our
  own rules would take years and be worse. What makes the product different is how we present
  results, the PDF checks and the honesty about limits, not detection.
- **A real browser (Playwright + Chromium), not fetching the HTML.** Many checks need the page as
  rendered: colour contrast needs computed CSS, target size needs the layout, and content built
  by JavaScript doesn't exist in the raw HTML. Alternative: jsdom (fast, but has no layout, so
  contrast and size checks can't run). Puppeteer would also work; Playwright has the official
  `@axe-core/playwright` integration and better defaults.
- **A fresh browser context per scan.** Each scan runs in an isolated session (no shared cookies or
  cache), so one scan can't affect another. axe-core also requires it.
- **Test against WCAG 2.2 AA** (tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`). AA is the level
  that the law points to: the ADA Title II rule (2.1 AA), the EAA via EN 301 549 (2.1 AA), and most
  contracts. 2.2 is the current version and includes 2.1.
- **Three result buckets.** `violations` = definitely failed. `passes` = checked and fine.
  `incomplete` = axe couldn't decide, so a human must look. The third bucket matters: automated
  testing can't prove a site is accessible.

**Verified with:** W3C's deliberately broken demo page (`/WAI/demos/bad/before/home.html`).
6 failed rules: missing alt text on 33 images, an unlabelled select, low contrast, no `lang`,
empty links, and small touch targets. The fixed version (`/after/`) had 1. That remaining
`target-size` failure is in W3C's own demo banner, and target size (2.5.8) was only added in
WCAG 2.2 (2023), after the demo was made. This is a good example of the standard moving.

## Step 2: Say exactly where each problem is and how to fix it

**Built:**
- `src/lib/runScan.ts`: the scan engine (replaces the logic in step 1's script).
- `src/lib/fixes.ts`: a plain-English fix guide for 37 common rules.
- `src/lib/contrast.ts` (+ tests): the WCAG contrast maths.
- `src/lib/reportHtml.ts`: the HTML report.
- `src/selfCheck.ts`: scans our own report.

`npm run scan -- <url>` now writes `output/<host>/report.html` with screenshots.

**For every failing element the report shows:**
- **Where:**
  - the page region (header, navigation, main, footer…), worked out with `el.closest()` on landmark elements and roles
  - the nearest heading above it, using `compareDocumentPosition`
  - its own text
  - a cropped screenshot with a red outline drawn around it
  - its HTML and a CSS selector you can paste into DevTools
- **Why:** axe's own reason for that specific element.
- **How:** a plain-English fix with a before/after example. For colour contrast, the exact replacement colour.

**Decisions**
- **Our own fix guide on top of axe.** axe's messages are written for developers ("aria-labelledby
  attribute does not exist, references elements that do not exist…"). Business owners need "who is
  affected and what to change". Rules we haven't written a guide for fall back to axe's message and
  its Deque reference link, so nothing is ever blank.
- **Reasons are split into "problems" and "any one of these".** axe has three kinds of check:
  `all` (every one must pass), `none` (none may be true) and `any` (one passing is enough). For
  `any`, axe lists every alternative that failed (alt, aria-label, aria-labelledby, title…). Shown
  as one sentence, that list looked like five problems. It is really one problem with five
  possible fixes, so we present it that way.
- **Contrast suggestions.** We implemented the WCAG relative-luminance formula ourselves (unit
  tested against known values: `#777777` on white = 4.48:1, and the fix suggested is `#767676`, the
  well-known lightest grey that passes). The suggestion mixes the text colour towards black or white
  in 1% steps until it passes, so the hue stays the same and the change is as small as possible.
- **Screenshots: outline the element, crop, then restore.** We scroll the element to the centre,
  add a temporary red outline, take a cropped screenshot with 80px of surrounding page, then put the
  original styles back so the change can't affect later checks. Hidden (zero-size) elements and
  elements inside iframes or shadow DOM are reported without a screenshot. We take at most 5
  screenshots per rule and 60 per scan, to keep scans fast.
- **The report must be accessible itself.** `npm run selfcheck` runs our scanner on our own
  report. On its first run it failed: the "current colour" sample showed the low-contrast text on
  purpose. We replaced it with colour chips (boxes with no text) next to normal-contrast labels. It
  now passes.
- **Static HTML file for now, not a web app.** This keeps the step about what to show, not about
  servers. The same `ScanReport` data will feed the web page in a later step.
