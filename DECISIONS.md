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

## Step 2b: Match the WCAG standard exactly: versions, levels, every criterion

**Built:**
- `scripts/build-wcag-data.ts`: makes `src/data/wcag-criteria.json` from W3C's official data.
- `src/lib/wcag.ts`: versions, levels, scope, and the axe rule mapping.
- `src/lib/conformance.ts`: status per criterion, totals per level, and the verdict.
- Both have tests.
- The CLI now takes `--version 2.0|2.1|2.2`, `--level A|AA|AAA` and `--best-practice`.

**Decisions**
- **W3C's own data is the source of truth.** W3C publishes WCAG as JSON
  (`https://www.w3.org/WAI/WCAG22/wcag.json`, the file behind its "How to Meet WCAG" quick
  reference). We keep a trimmed copy in the repo. Scans don't depend on w3.org being up, and any
  change to the standard shows up as a git diff. `npm run wcag:data` refreshes it.
- **Tests pin the official counts.** WCAG 2.0 = 61 criteria (25 A / 13 AA / 23 AAA),
  2.1 = 78 (30 / 20 / 28), 2.2 = 86 (31 / 24 / 31). If the data or the level logic is ever
  wrong, the tests fail.
- **Levels and versions are cumulative, as WCAG defines them.** A Level AA target means every A
  criterion and every AA criterion. 2.2 includes 2.0 and 2.1, minus 4.1.1 Parsing.
- **4.1.1 Parsing.** It was removed in WCAG 2.2 as obsolete. W3C's data gives it no level, so the
  build script records it as Level A, which is what it was in 2.0 and 2.1. W3C's 2023 errata says it
  should be treated as always satisfied for HTML. axe has also deprecated its duplicate-id rules,
  so for 2.0 and 2.1 targets it shows as "manual".
- **Rules are chosen by criterion, not by axe's level tags.** We run every trusted axe rule that
  tests at least one criterion in scope. When a rule maps to several criteria (e.g. `meta-refresh`
  covers 2.2.1 A, 2.2.4 AAA and 3.2.5 AAA), only the criteria inside the target are reported.
  W3C defines the levels; axe only supplies the tests.
- **We skip axe's "experimental" and "deprecated" rules.** Experimental rules are still being
  tuned and can give false positives. Accuracy comes before coverage.
- **Every criterion in scope gets one of five statuses.** We never say "conforms":
  - **Fails:** a rule found a violation. A machine can prove a failure.
  - **Needs review:** axe found something it couldn't decide.
  - **Passed automated checks (verify manually):** the rules passed, but they only cover part of
    the criterion. A pass is never a proof.
  - **No relevant content detected:** e.g. no video on the page, so the caption rule had nothing
    to check.
  - **Manual check required:** no automated rule exists for it.

  The worst outcome wins: one failing rule fails the criterion. A rule can fail on some elements
  and pass on others, so in the table each rule appears once, with its worst outcome.
- **Best-practice rules are opt-in and kept separate.** axe's best-practice rules (headings in
  order, landmarks…) are useful but are not WCAG requirements. They appear in their own section and
  never affect the verdict.
- **The verdict follows WCAG's definition of conformance.** Any failing criterion at or below the
  target level means "Does not conform". Otherwise: "No automated failures… conformance not
  confirmed, N criteria need a person."

**Key fact for interviews:** axe can test 26 of the 86 WCAG 2.2 criteria at all levels (21 of the
55 at Level AA), and most of those only partly. That is why a tool can find failures but never
certify conformance, and why "overlay" products promising automatic compliance are misleading.

**Verified with:** the W3C broken demo page at four targets. 2.0 A: 4 criteria fail. 2.1 AA: 5
(adds 1.4.3 Contrast). 2.2 AA: 6 (adds 2.5.8 Target Size, new in 2.2). 2.2 AAA: 7 (adds 1.4.6
Contrast Enhanced, 7:1). Each change matches what the standard says. The self-check now runs at
2.2 AAA plus best practices. It caught that our report's link and label colours only reached the
AA contrast level, so we used our own contrast code to pick colours that reach 7:1.
