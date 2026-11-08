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
