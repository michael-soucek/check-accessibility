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

## Step 3: The website (URL box → progress → report)

**Built:** a Next.js 16 app in the same repo (`npm run dev`, port 3600).
- `/`: the URL form, with WCAG version and level radios and a best-practice option.
- `POST /api/scans`: validates the request, rate-limits, runs the SSRF check, and queues a job.
- `GET /api/scans/:id`: progress for polling.
- `GET /api/scans/:id/shots/:name`: the highlighted screenshots.
- `/scans/:id`: shows progress, then the report.
- `src/server/jobs.ts`: the in-memory queue. `src/server/rateLimit.ts`: limits per IP.
- `src/lib/safeUrl.ts`: SSRF protection (60 tests in total now).
- The report was rebuilt as a React component (`src/components/report/Report.tsx`). The website
  renders it, and the CLI renders the same component to a static file with `renderToStaticMarkup`.

**Decisions**
- **One report component, two outputs.** Before, the CLI built its HTML from strings. Now the CLI
  and the website use the same React component and the same CSS files, so they can't drift apart.
- **Jobs and polling, not one long request.** A scan takes 5–30 s and starts a whole browser.
  The POST returns a job id immediately (HTTP 202 Accepted). The page polls every 1.5 s and
  shows progress. At most 2 scans run at once; the rest wait in line and see their position.
  Each scan has a 90 s hard timeout.
- **In memory for now, on purpose.** The queue is a `Map` on `globalThis` (which survives
  Next.js hot reloads in development). Finished reports are written to `data/scans/<id>/` so
  links keep working after a restart. Limits: jobs in progress are lost on restart, and it can't
  spread across machines. That's why the next step moves to a database queue and a separate
  worker.
- **SSRF protection in three layers:**
  1. `normalizeUrl`: http/https only, no `user:pass@`, ports 80/443 only, no
     localhost/.local/.internal names.
  2. `assertPublicHost`: resolves DNS and refuses if any address is private, loopback,
     link-local (including 169.254.169.254, the cloud metadata service), CGNAT, multicast or
     reserved. It also checks private IPv4 addresses hidden inside IPv6 (`::ffff:10.0.0.1`,
     NAT64).
  3. Inside the browser, `context.route("**/*")` re-checks every request the page makes
     (redirects, images, scripts), and service workers are blocked so nothing can get round it.

  Tested: `localtest.me` (a public name that points to 127.0.0.1) is caught by the DNS check.
  **Known gap:** DNS rebinding (a name that resolves to a public address when we check and a
  private one a moment later). The fix for production is the network itself: run the worker
  where the firewall blocks all private ranges. That's defence in depth, so we don't rely on
  code alone.
- **Rate limit:** 10 scans per IP per 10 minutes, as a sliding window, with a `Retry-After`
  header. It's in memory for now and moves to the database with the queue.
- **Honest errors instead of empty reports.** Bot-protection pages (Cloudflare "Just a moment…")
  → "blocked". 401/403 → "needs a login or refused our visit". 404/5xx → a clear message.
  Timeouts → a clear message. Pages with a password field and redirects get a "Please note"
  warning. Visitors only ever see messages we wrote; internal errors are logged, never shown.
- **Path traversal protection** on the screenshot route: ids must be UUIDs and file names must
  match `^[a-z0-9-]+\.png$`.
- **Unguessable scan URLs** (random UUIDs) and `noindex` on results pages, so one person's results
  don't show up in search engines.
- **Accessibility of the site itself:**
  - A skip link, and real labels on every field.
  - `<fieldset>`/`<legend>` round each radio group.
  - Errors are linked to the field with `aria-describedby`, announced with `role="alert"`, and focus
    goes back to the field.
  - The button uses `aria-disabled` while sending (a disabled button drops focus).
  - Progress is in a `role="status"` live region.
  - When the report arrives, focus moves to its heading.
  - The progress bar animation stops if the user prefers reduced motion.
  - 44px touch targets.

  `npm run selfcheck -- http://localhost:3600/` scans the home page and a results page: both
  pass WCAG 2.2 AAA plus best practices.

**Bugs found while testing (worth telling in an interview):**
- **Missing spaces** ("21can", "All 55WCAG"). The Next 16 compiler drops the space after `{expr}`
  or `</tag>` when the same block of JSX text contains an HTML entity like `&apos;`. Fix: use
  real characters (’ “ ”) instead of entities.
- **`localhost:3000` gave the wrong error** ("only http/https"). The URL parser read `localhost:`
  as a scheme. Now we only treat text as a scheme if it has `://` or is a known one
  (`javascript:`, `mailto:`…). The local-address check now runs before the port check.
- **The BBC home page crashed the scan** ("Unable to capture screenshot" on the overview image).
  An optional screenshot must never fail the whole scan, so it is now best-effort with its own
  timeout.

## Step 4a: SQLite job queue, ready for one free server

**Hosting choice: one Oracle Cloud "Always Free" server (ARM, Ubuntu 24.04).** Free hosts that
split the site across services (Vercel + Supabase + Cloud Run) need a database server, because
the website and the scanner run on different machines. On one server everything is one process,
so the only thing missing was *durability*: surviving restarts. That's what SQLite gives.

**SQLite (built into Node 22 as `node:sqlite`), not Postgres.** One file (`data/app.db`), no
database server, no password, no extra dependency. Two tables:
- `scans`: the job queue *and* the history (status, progress, error, attempts, timestamps).
- `rate_hits`: one row per scan request, keyed by a *hash* of the IP (we don't keep raw IPs).

Reports stay as `report.json` files next to their screenshots; the database holds job state.
Scaling story: with several scanner machines, the same tables move to Postgres almost unchanged.

**Queue behaviour:**
- **Claiming a job is one SQL statement** (`UPDATE … WHERE id = (SELECT oldest queued) RETURNING *`),
  so two scanners can never take the same job.
- **On boot** (`src/instrumentation.ts`), scans left `running` by a crash go back in the queue and
  start without waiting for a visitor. Each has an `attempts` count: a page that kills the
  server twice is marked failed instead of crashing it forever ("poison message").
- **Clean-up** deletes reports older than 30 days every 6 hours, so the disk can't fill up.
- **Prepared statements with `?` placeholders**: values are never pasted into SQL, so no SQL
  injection.

**Rate limit fix:** behind Caddy, the *last* `x-forwarded-for` address is the real one. The
first can be typed by the visitor to dodge the limit.

**Deployment (`Dockerfile`, `compose.yaml`, `deploy/`):**
- **Docker image** from Microsoft's official Playwright image, which has Chromium for ARM.
  Playwright is pinned to the exact same version (1.65.0).
- **The build runs typecheck, tests, then the build.** A failing test stops the deploy and the
  old version keeps running.
- **The app runs as a non-root user.**
- **Caddy** in front gets HTTPS certificates automatically, adds security headers (HSTS,
  nosniff, no framing), and caps request size. The app itself is not reachable from outside.
- **Egress firewall** (`deploy/egress-firewall.sh`, applied at every boot): the kernel blocks the
  app container from connecting to any private address. This closes the DNS-rebinding gap that
  `safeUrl.ts` alone can't. The app uses public DNS (1.1.1.1), because Oracle's internal DNS
  is on a blocked address.
- **`deploy/push.sh`** copies the code over SSH (rsync) and rebuilds. No GitHub needed.
- Free domain until we buy one: `<ip-with-dashes>.sslip.io` resolves to the server and gets a
  real certificate.

**Bugs found while building this (interview-worthy):**
- **`next build` failed with "database is locked".** The build loads every route in 7 parallel
  processes, and each one opened the database and created tables at import time. Fix: open
  the database lazily on first use, so builds never touch it.
- **`next build` couldn't load TypeScript 7** (the new native compiler). Fix: Next's built-in
  type check is off; `tsc` runs separately before every build.
- **My first crash test was invalid.** `kill -9` hit `npx`, not the real `next-server` child, so
  the "restarted" server failed with port-in-use and the old one finished the scans. The clue was
  `attempts = 1` on scans that should have been retried. Re-run killing the process that owns
  the port: the 2 interrupted scans finished with `attempts = 2`.

### Step 4a addendum: getting the Oracle server (2026-11-08)

- **Problem:** the console said "Out of host capacity" in all three Chicago data centres. Free ARM servers are popular and Oracle hands them out as capacity frees up.
- **Choice:** `deploy/oci-retry.sh`, using the Oracle CLI with an API signing key (`~/.oci/config`, the private key never leaves the Mac). It builds the network once (VCN, internet gateway, default route, public subnet, security list allowing only 22/80/443), then retries `instance launch` across AD-1..3 every few minutes, 2 OCPU/12 GB then 1/6, until one succeeds, and sends a Mac notification with the IP.
- **Alternative:** clicking "Create" in the console by hand every hour, or upgrading to Pay As You Go (which gets priority capacity but needs care to stay at $0).
- **Safety details:** it checks for an existing `a11y-server` before every round so it can never create two; it stops on errors that are not capacity (limits, permissions, bad parameters) instead of looping forever.
- **Network in plain words:** the VCN is our private network; the internet gateway is its door; the route table says "anything not local goes out the door"; the security list is Oracle's firewall in front of the server (the iptables rules on the server are a second, inner layer).

## Step 5: the automated score (2026-11-08)

**What:** every report now shows a 0–100 "automated score", how it was worked out, and the "biggest wins" (the fixes that would raise it most, linked to the problem). Code: `src/lib/score.ts`, tests in `score.test.ts`.

**The formula, in one breath:** take every automated WCAG rule that applied to the page; each counts once, weighted by severity (critical 10, serious 7, moderate 3, minor 1); score = weight that passed ÷ weight that applied, rounded down.

| Choice | Alternative | Why |
|---|---|---|
| Per rule, counted once | Per element (each failing element costs points) | Per element punishes long pages: one repeated mistake on a 500-item list would sink the score, though one CSS change fixes it. Per rule measures how many *kinds* of problem there are, which matches the work to fix them. |
| Weights 10/7/3/1 by axe severity | Equal weights; weights by WCAG level (A > AA) | Level says how *basic* a requirement is, not how much a failure hurts. A missing form label (critical) locks people out; a minor issue is an annoyance. Same weights as Google Lighthouse, so the number feels familiar. |
| Rules a person must review, rules with nothing to test, best-practice rules: not counted | Count "needs review" as half a fail | We don't know their result, and guessing would make the number dishonest. Best practice is not WCAG, and the score is about WCAG. |
| Round **down** | Normal rounding | A page with any failure can never show 100. |
| Called "automated score", with "100 means no automated failures, not that the page is accessible" printed next to it | Letter grade, or "accessibility score" | Automation covers about a third of WCAG; a bare number invites "we scored 100, we're compliant". Same honesty rule as step 2b. |
| Read each rule's severity from axe in the page (`axe._audit.rules`) | Hard-code a table of 100+ rules | axe only reports severity for rules that *failed*; passed rules need it too. Reading it from the same axe that ran keeps them in sync on upgrades. It's an internal field, so a missing value falls back to "moderate" (tested). |

**Checked on real pages:** W3C's deliberately inaccessible demo scores 58 (6 of 16 rules fail); W3C's fixed version of the same page scores 94. Its one failure is touch-target size, a WCAG 2.2 rule newer than the demo, so that is correct, not a false alarm.

**Also fixed:** on a phone, a long page address in the report header made the page scroll sideways (it was there before this step); the header now wraps.

## Step 6: the PDF checker (2026-11-08)

**What:** `/pdf` on the website and `npm run pdf -- file.pdf` on the command line. Ten automated checks, each linked to its WCAG success criterion and the W3C technique (PDF1, PDF16 …) that explains the fix, plus eight things a person must check. Same score formula as web pages (step 5). Code: `src/lib/pdf/checkPdf.ts`; report: `src/components/report/PdfReport.tsx`; browser side: `src/components/PdfChecker.tsx`.

**The checks:** tagged · real text, not a scan · title · viewer shows the title · language · images have alt text · tables have header cells · headings tagged (and no skipped levels) · form fields have names · long documents have bookmarks (best practice) · security settings don't lock out screen readers (PDF/UA).

| Choice | Alternative | Why |
|---|---|---|
| Check the PDF **in the browser**; the file is never uploaded | Upload it and check on the server, like web pages | A PDF the user picks is already on their computer, so the browser is allowed to read it (unlike other websites, see step 4a). Private documents (contracts, medical letters) never leave the device, and it costs the server nothing. The same code also runs in Node for the CLI and tests. |
| pdf.js (Mozilla, the engine inside Firefox) | veraPDF, the reference PDF/UA validator | veraPDF is excellent but is Java and runs on a server, which would undo the point above. Our checks cover the problems that matter most to screen reader users, and say which WCAG criterion each is. veraPDF's full PDF/UA rule set (Matterhorn Protocol) could be added later as an optional server check. |
| pdf-lib for form fields only | pdf.js for everything | Found while testing: pdf.js only sees a field's tooltip if it's stored on the box on the page; it's often on the parent field (always, for radio groups). Using pdf.js alone would have reported labelled fields as failures. pdf-lib reads the raw form structure. |
| Things that can't be checked without tags show **"Can't check without tags"** | Mark them failed, or passed | An untagged PDF already fails the tagging check. Counting the same root cause four times would be unfair; calling them "passed" would be false. |
| "Where" = page number + nearest heading (+ table caption, field name) | Page number only | Same goal as the web report: you can find it without hunting. "Page 4: Image 2, after the heading 'Results'". |
| **XFA forms → "Needs review", not "Fails"** | Fail them like any other unnamed field | Found by testing the real IRS W-9: its 23 fields have no names in the standard form layer, but it also has an Adobe XFA layer that holds names only Acrobat reads (XFA was dropped from the PDF standard in 2.0, and Chrome, Edge, Preview ignore it). For most readers the fields really are unnamed, but we can't prove Acrobat users don't hear names, so a person should test. |
| Bookmarks expected from 21 pages | Every document, or never | Our threshold. Short documents are easy to scroll; for long ones bookmarks are the table of contents. It's a best-practice suggestion, not a WCAG failure, and isn't scored. |
| 50 MB limit | No limit | The whole file sits in the browser's memory. |

**Safety:** older pdf.js could compile code from inside a PDF (the CVE-2024-4367 security hole). pdf.js 6 removed that feature entirely, so there's nothing to switch off.

**Testing:** `test/fixtures/make-pdfs.mjs` builds six small PDFs (good, untagged, partially fixed, form, form with XFA, scan-like) with Chrome and pdf-lib; each test checks the exact results and "where" text. Real-world: IRS W-9 (6 pages) checks in under 1 second in the browser. Our own `/pdf` page and the PDF report pass our checker at WCAG 2.2 AAA.

### Oracle: upgraded to Pay As You Go (2026-11-08)

After about 90 "Out of host capacity" answers on the free tier, the account was
upgraded to Pay As You Go. Upgraded accounts get first pick of spare servers;
the server itself stays inside the Always Free limits (2 of 4 ARM CPUs, 12 of
24 GB, 50 of 200 GB disk), so the expected bill is $0. Safety net: a $1 monthly
budget (`a11y-1-dollar-alert`) that emails when actual spend passes 1 cent or
$1, or when the month is forecast to pass $1. Oracle checks budgets roughly
hourly, so this catches a mistake within a day, not within a minute.

## Step 8: the manual checklist (2026-11-08)

**What it does.** Under every scan report there's now "Check the rest yourself": one entry
per WCAG criterion the scan didn't already fail (54 for a typical WCAG 2.2 AA scan). Each has
2-3 plain-language test steps, a link to W3C's Understanding page, and four choices: Not
checked yet / Passes / Fails / Doesn't apply, plus a notes box. A result box at the top
combines the machine's findings with yours, and you can download everything as a CSV.

Files: `src/data/manualTests.ts` (the test steps), `src/lib/manualReview.ts` (the logic,
unit-tested), `src/components/ManualChecklist.tsx` (the page part).

- **Choice: criteria the scan already failed are left off the list.** Alternative: list all
  of them. Why: a proven failure isn't something to "check", it's something to fix; asking a
  person to mark it would invite them to overrule the evidence.
- **Choice: "passed automated checks" and "nothing detected" are still on the list.** Why: our
  rule from step 2b. A machine pass is never proof, and "no video detected" can be wrong
  (a video inside a widget axe can't see).
- **Choice: the combined result only says "conforms" when every item is marked, and says it
  rests on the user's judgment.** One failure anywhere, machine or human, means "does not
  conform". Unchecked items mean "not finished", never "probably fine". This matches WCAG's own
  definition: conformance means every criterion at the level is met.
- **Choice: the test steps are our own words, written for non-experts.** Alternative: link
  only to W3C's pages. Why: W3C's documents are precise but long; someone mid-check needs "put
  the mouse away and press Tab". We link to W3C for the full detail, and don't copy its text.
  A unit test makes sure every one of the 87 criteria has steps.
- **Choice: `onlyIf` hints instead of hiding criteria.** e.g. captions "only apply if the page
  has recorded video with sound". The person marks "Doesn't apply", so the record shows it was
  considered rather than silently skipped.
- **Choice: answers are saved in the browser (localStorage), per scan.** Alternative: save on
  the server. Why: there are no accounts yet (step 7), and anyone with a scan link could
  otherwise overwrite someone else's answers. Nothing leaves the browser. When accounts arrive
  this moves to the database.
- **Choice: CSV download.** Opens in Excel, Numbers and Google Sheets, which is where audit
  results usually end up. Notes starting with `=`, `+`, `-` or `@` get a leading apostrophe so
  a spreadsheet can't run them as formulas (CSV injection).
- **Accessibility of the checklist itself.** Each criterion is a `<fieldset>` whose `<legend>`
  contains a real `<h4>`, so screen-reader users can jump criterion to criterion by heading, and
  every radio button is announced with its criterion. "Clear my answers" asks for a second
  click on the page instead of a browser pop-up. Self-check at WCAG 2.2 AAA + best practices:
  PASS. No horizontal scrolling at 390 px.
- **Not done (yet):** the PDF report's 8 manual checks are still a plain list; they could get
  the same treatment later.

### The site is live (2026-11-08)

**https://147-224-161-139.sslip.io** on the Oracle server (Ubuntu 24.04, ARM, 2 CPU / 12 GB,
50 GB disk, Chicago). sslip.io is a free service that turns an IP address into a host name, so
Caddy could get a real HTTPS certificate before we own a domain. When we buy one, only `DOMAIN`
in the server's `.env` changes.

What went wrong getting here, and the fixes (good interview material: every one was caught by
a check, none reached users):
- **The retry script launched 6 servers instead of 1.** With `--wait-for-state`, the CLI prints
  "Action completed. Waiting…" before the server id, and the script only accepted output that
  *started* with the id, so it never saw its own success. It ran over the free CPU limit for
  about 10 minutes (a few cents); the extras were stopped at once and then deleted with the
  user's OK. Fix: match the id anywhere in the output. Lesson: when a loop creates things that
  cost money, check "does one already exist?" before every attempt, not once per round.
- **The server couldn't be reached.** The subnet's route table was empty: no route to the
  internet gateway (the script's route step had run during the first, failed sign-in). Fixed by
  adding the 0.0.0.0/0 → internet gateway route.
- **The first build failed on the server.** `rsync --exclude data` skipped *every* folder named
  `data`, including `src/data` with the WCAG files. Fix: `--exclude /data` (top level only).
  The build stopping was the safety net working: the Dockerfile runs typecheck and tests first.
- **The second build failed too.** Next.js generates the `PageProps`/`RouteContext` types during
  a build; the Mac had them left over, a clean server didn't. Fix: `next typegen` before `tsc`
  in the Dockerfile. Lesson: "works on my machine" is exactly what a clean build catches.

Verified live:
- HTTPS with HTTP/2 and HTTP/3, http:// redirects to https://, all security headers present.
- A real scan through the public site: W3C's "bad" demo scores 58, same as locally.
- The website refuses `http://169.254.169.254/` (Oracle's internal metadata address).
- The kernel firewall, tested with raw connections from inside the app container: Oracle
  metadata (169.254.169.254), the server's private address, the network's DNS (10.0.0.1) and the
  host's SSH are all refused; the public internet works.
- **Accepted:** the app can reach our own Caddy through the Docker gateway (172.30.0.1:80/443).
  That's our own public website, which anyone can already reach, so it reveals nothing. Blocking
  it would need bridge-level filtering for no real gain.

## Step 7a: site scans (2026-11-08)

**What it does.** The form has a new choice, "Up to 10 pages of the site". The checker scans the
start page, picks 9 more pages, scans them one by one, and shows one site report: the average
and lowest score, problems ranked across the site, problems that are on every page ("fix once,
fixed everywhere"), and a table of pages, each linking to its full page report and checklist.

Files: `src/lib/crawl.ts` (choosing pages; robots.txt; sitemaps), `src/lib/siteReport.ts`
(combining page reports), `src/server/sites.ts` (running a site scan), `src/server/safeFetch.ts`,
`src/app/sites/[id]`, `src/app/api/sites`, `src/components/SiteProgress.tsx`,
`src/components/report/SiteReport.tsx`.

- **Choice: a sample of 10 pages, not the whole site.** Alternative: crawl everything. Why: each
  page is a full browser scan (~15 s) on a free 2-CPU server; some sites have millions of pages.
  And W3C's own evaluation method (WCAG-EM) samples too.
- **Choice: a *structured* sample.** Pages are grouped by the shape of their address (first
  folder + depth: every `/blog/2024/x` is one group), and we take one from each group in turn,
  so we see the blog template, the contact form and the shop page, not 10 blog posts.
  Pages in the start page's folder come first: someone who enters example.com/shop/ means the
  shop. (First version didn't do this; the W3C demo scan wandered off to W3C's legal notice
  while skipping the demo's own pages. Caught by a real test run, fixed, test added.)
- **Choice: candidate pages come from the rendered start page's links plus the sitemap.** Links
  are read by the real browser during the scan, so menus built by JavaScript count.
- **Choice: be a polite crawler.** We follow robots.txt for the pages *we* choose (not for the
  page the user typed: that's a person asking, like a browser). We never pick links that do
  something (log out, add to cart, delete), and skip files (PDF, images, zips).
- **Choice: site pages are ordinary scan jobs with a `site_id`.** Alternative: a separate
  "crawl" worker. Why: they get the existing queue, timeouts, crash recovery and 30-day clean-up
  for free. A site row only tracks the sample.
- **Choice: fair queue.** Single-page scans always go first, and site pages may only use one of
  the two scanner slots, so one person's 10-page scan never makes everyone else wait minutes.
  A site scan costs 5 against the rate limit (2 per 10 minutes per visitor).
- **Choice: `advance()` is idempotent and also runs when someone views the progress.** If the
  server restarts mid-scan, the next poll moves the site scan on; it can't get stuck.
  Queuing the sample is guarded by an atomic `UPDATE … WHERE expanded = 0`, so it never
  happens twice.
- **SSRF for robots.txt/sitemaps:** `safeFetchText` checks every redirect hop's address, caps
  the size (reads in chunks, doesn't trust Content-Length) and the time.
- Verified: real 10-page scan of the W3C demo site (all 7 demo pages + 3 others), every "where"
  link lands on the right problem in the page report, self-check AAA PASS on the site report and
  the form, no horizontal scrolling at 390 px. 98 tests.

## Step 7b: accounts with email sign-in links (2026-11-09)

**What it does.** "Sign in" in the menu: type your email, get a link, press "Sign in". The first
sign-in creates the account. Signed in, every scan you start is listed under "Your scans", and
the manual checklist saves to your account instead of the browser (answers already in the
browser move over automatically). You can sign out, and delete your account.

Files: `src/server/auth.ts`, `src/server/mail.ts`, `src/server/history.ts`, `src/app/signin`,
`src/app/account`, `src/app/api/auth/*`, `src/app/api/checklist/[id]`.

- **Choice: email links, no passwords** (the user's choice of three; passkeys and
  email+password were the others). Nothing to leak or forget; the inbox is the key, as it
  already is for "forgot password" on most sites. Cost: needs an email-sending service and a
  domain we own (see "To switch it on").
- **Tokens and sessions are stored only as SHA-256 hashes.** A copy of the database can't be
  used to sign in. Tokens are 256 random bits, work once (marked used in the same SQL statement
  that checks them, so two simultaneous clicks can't both succeed) and expire in 15 minutes.
- **The link opens a page with a "Sign in" button; only the button (a POST) uses the token.**
  Why: Outlook "Safe Links" and corporate email scanners open every link in an email; if opening
  it signed you in, the scanner would burn your one-time link.
- **Links are built from the configured `PUBLIC_URL`, never from the request's Host header.**
  Otherwise an attacker could request a link for *your* email with a forged Host, and the link
  in your inbox would send your token to their server ("host header injection").
- **Cookie: HttpOnly, Secure, SameSite=Lax, 30 days. Plus an Origin check on every POST/PUT.**
  Two independent defences against cross-site request forgery.
- **Abuse limits:** 3 links per email address per hour (so nobody can flood a stranger's inbox),
  and a per-visitor limit in its own bucket, separate from scans.
- **Retention:** scans of signed-in users are kept a year; anonymous ones 30 days.
- **Deleting an account** removes the user, sessions and checklist answers (database foreign keys
  with ON DELETE CASCADE). Scan reports stay, unlinked, because others may hold their links.
  Confirmation is typing DELETE, not a browser pop-up.
- **Checklist answers are cleaned on the server** (`cleanAnswers`, only real criteria and the
  three allowed values, notes capped), never stored as sent.
- Verified in a real browser: sign in, opening the link alone doesn't sign in, a used link fails
  in another browser, a scan appears in history with its score, checklist answers save to the
  account and load in another signed-in session, a forged cross-site sign-out gets 403, wrong
  delete confirmation keeps the account, account deletion leaves 0 users/sessions/answers.
  Accessibility (WCAG 2.2 AAA + best practices): sign-in, check-email, verify and account pages
  all pass. 106 tests.

**To switch it on for real** (the user's part, then mine): buy a domain; create a free Resend
account; verify the domain in Resend (adds DNS records); put `RESEND_API_KEY` and
`MAIL_FROM="Accessibility Checker <signin@domain>"` in the server's `.env`, change `DOMAIN`,
point the domain's DNS at 147.224.161.139, and redeploy. Until then the live site says sign-in
isn't switched on yet; locally, `MAIL_LOG_LINKS=1 npm start` prints links to the log.

### Step 7b addendum: "Continue with Google" and "Continue with GitHub" (2026-11-09)

- **Choice: add OAuth to our own sign-in, not switch to Supabase** (which the user's language
  sites use). Why: those sites have no database of their own (Vercel), so Supabase gives them
  one plus sign-in. Here accounts would then live on Supabase's servers and scans/checklists on
  ours, two systems to keep in sync. Same visitor experience, one system.
- **Choice: Google and GitHub; not Apple** (needs a $99/year Apple developer account) for now.
  GitHub because the people fixing accessibility problems are mostly developers.
- **No OAuth library**: two providers, each a few URLs, in `src/server/oauth.ts`. Easier to
  explain line by line in an interview than a framework.
- **Security details:**
  - `state` in a short-lived HttpOnly cookie, checked on return: stops "login CSRF" (an
    attacker slipping a code from *their* Google account into *your* browser, so your scans land
    in their account).
  - PKCE for Google: an intercepted code is useless without the verifier only our server has.
  - Only *verified* emails count. GitHub lets you add any address to your account unverified;
    trusting that would let someone add your email and sign in as you.
  - Google's ID token comes straight from Google's token endpoint over HTTPS in answer to our own
    request, so (as OpenID Connect allows) we don't verify its signature, but we do check it's
    for our app (`aud`), from Google (`iss`), not expired, and the email is verified.
  - Accounts are matched by the provider's permanent id (`identities` table), not by email, so
    changing your Gmail address doesn't lock you out. A *new* identity joins the account with
    the same verified email, so Google, GitHub and email links all reach one account.
- Minimal permissions: Google `openid email`, GitHub `user:email`. We never see contacts,
  repositories or anything else.
- A provider without keys in `.env` shows no button. Tested with faked Google/GitHub replies
  (8 tests: wrong state, wrong app, expired, unverified, account linking, changed email) and on
  the real pages: forged return → error page, "Cancel" → friendly message, page passes WCAG
  2.2 AAA. 114 tests.

**To switch on (user's part):** Google Cloud console → APIs & Services → Credentials → OAuth
client ID (Web), redirect URI `https://<domain>/api/auth/callback/google`; GitHub → Settings →
Developer settings → OAuth Apps → New, callback `https://<domain>/api/auth/callback/github`.
Then the IDs and secrets go in the server's `.env`. Best done once the real domain exists, since
the addresses are registered with Google and GitHub.

## Going live on checkaccessibility.org (2026-11-09)

- **Domain: checkaccessibility.org** (Cloudflare Registrar). Chosen over wcagcheck.org because the
  site is for the US *and* Europe: EU law names EN 301 549 (whose web chapter is WCAG 2.1 AA), US
  law the ADA, the UK WCAG 2.2. Everyone, though, searches for "check accessibility". Region
  pages (ADA, EAA, UK) will explain which WCAG level each law means.
- **DNS only (grey cloud), not proxied by Cloudflare.** Through the proxy, every request would
  come from a Cloudflare address, breaking the per-visitor rate limit (it trusts only the last
  X-Forwarded-For entry, added by Caddy). Caddy gets its own Let's Encrypt certificate.
  `www.` and the old sslip.io address redirect permanently, keeping the path, so old links work.
- **Waited for public DNS before switching the server**, so Caddy wouldn't fail certificate
  requests repeatedly and hit Let's Encrypt's failed-validation limit.
- **Email: Resend**, domain verified with DKIM (TXT `resend._domainkey`), SPF/bounce CNAMEs
  (`send`, `rsend`) and a monitoring-only DMARC (`p=none`). Added by hand rather than Resend's
  "auto configure", which would give Resend permanent write access to the DNS.
- **Secrets never touch the repo or the chat**: `deploy/set-secret.sh` reads a value at a hidden
  prompt and sends it over SSH on stdin into the server's `.env` (mode 600).
- **Analytics: Cloudflare Web Analytics.** Free, no cookies, no personal data, so no cookie
  banner (good for GDPR, and cookie banners are often accessibility failures themselves).
  Vercel Analytics wasn't an option (we're not on Vercel). The script is **not** loaded on
  `/signin/verify`, because that page's address contains the one-time sign-in token and the
  analytics script reports page addresses.
- **Google Search Console:** Domain property `sc-domain:checkaccessibility.org`, verified with a
  TXT record added by hand (not by granting Google access to Cloudflare). Sitemap submitted;
  homepage indexing requested (the account's daily request quota, shared with the other sites,
  ran out before `/pdf`; the sitemap covers it anyway). `robots.txt` keeps people's scan
  results, accounts and the API out of search; pages carry canonical links.
- **SEO clean-up (2026-11-12).** `/signin` left the sitemap and is now `noindex`: a sign-in form
  has nothing for a searcher, and a sitemap should list only pages we want in results. The home
  and PDF pages describe themselves as free tools with schema.org `WebApplication` data, built
  only from our own constants, so search engines can show them as tools rather than articles.

### Explainer pages, share cards, static pages (2026-11-13)

- **Content built only from what the scanner already uses.** `/rules/<axe rule>` (one per fix guide in
  `fixes.ts`), `/wcag/<num>-<w3c id>` (one per criterion in W3C's data, with our manual test steps
  and the axe rules that test it), `/contrast-checker` (the `contrast.ts` maths) and `/methodology`
  (this file, in plain words). Data in `src/lib/content.ts`; counts are computed, and a test pins
  them to the numbers above (26 of 86, 21 of 55). W3C's summaries are quoted, not paraphrased,
  and marked as the opening sentence when the exceptions list is cut off. Alternative: write our own
  plain-English summary of each criterion. Not done: 87 hand-written summaries are 87 chances to
  misstate a requirement; the manual test steps are already our plain words.
- **Reports link to our pages and keep the W3C/Deque links.** Links are absolute
  (`https://checkaccessibility.org/...`) because the CLI writes the same report to a file.
- **Public pages are static HTML.** The layout used to read the session cookie to choose "Sign in" or
  "Your scans", which made every page dynamic. The header now asks `GET /api/auth/me` from the
  browser; it shows "Sign in" until the answer comes, and `/signin` already sends a signed-in visitor
  on to `/account`. Consequence: the analytics id is baked in at build time, so it's now also a
  Docker build argument.
- **robots.txt no longer blocks `/scans/` and `/sites/`.** They carry `noindex`, and a crawler can only
  see that if it may fetch the page; a blocked URL can still be listed by its address alone.
- **Favicon and share card** rendered from `src/app/icon.svg` by `scripts/make-icons.ts` (Playwright's
  Chromium, no new dependency). Every page sets its own Open Graph title and URL (`src/lib/meta.ts`).
- Self-check (WCAG 2.2 AAA + best practices) passes on the new pages; no sideways scrolling at 390 px.

## Step 10: the browser extension (2026-11-16)

**What it does:** click the Check Accessibility icon (or press Alt+Shift+A) on any page, and a
side panel checks that page with the same rules, score and fix guides as the website. "Show on
page" scrolls to each problem and outlines it; "Download full report" saves the website's own
report as one HTML file; "Copy summary" gives plain text for a ticket. Code: `extension/`.

**Why build it:** the website can only load public pages. The extension checks the page already
open in the person's browser, so pages behind a login, carts, dashboards and bot-protected sites
all work. The scanner already said so in its "bot protection" error.

- **One report builder for both.** `src/lib/axeReport.ts` turns axe-core's results into issues,
  criterion statuses and the score, with no Playwright or Node code, so the extension imports it
  directly. `axeReport.test.ts` checks the same page both ways (website scanner vs. axe in the page
  + the builder) and requires the same verdict, score, problems and status for every criterion.
  Alternative: copy the logic into the extension. Not done: two copies drift, and then a page gets
  two different scores. Follow-up: `runScan.ts` should call the builder too. Not done in this
  step because that file had uncommitted changes from other work.
- **WXT** (wxt.dev) to build it: the file layout makes the manifest, it rebuilds and reloads
  while developing, and it can build for Firefox and Edge later. React + TypeScript like the site,
  so the report component and libraries are reused. Alternatives: plain files (no TypeScript or
  shared code), Plasmo (React-only, less active lately), CRXJS (writes no manifest for you).
  WXT reserves `@` for its own folder, so a tiny Vite plugin in `wxt.config.ts` points
  `@/lib`, `@/components`, `@/styles`, `@/data` at the website's `src/`.
- **Permissions: `activeTab`, `scripting`, `sidePanel`, `storage`. No host permissions.**
  `activeTab` means we can read a tab only after the person clicks our icon or shortcut on it,
  and only that tab, until it navigates. Chrome shows no scary "read all your data on all
  websites" warning at install, and the Web Store review is simpler. Cost: after the page
  navigates, "Check again" needs one more icon click. The panel explains why in plain words.
  Alternative: `<all_urls>` host permission, like most accessibility extensions. Not done:
  a privacy-first checker shouldn't be able to read every page you visit.
- **axe-core runs in the page's "isolated world"**, injected as a file (`axe.min.js`), so a page's
  own scripts and security policy can't block it or clash with it, and the page can't see it.
  Same axe-core version as the website (4.14.0, pinned exactly). Embedded frames (iframes) aren't
  checked, because that would need access to every site that can be embedded. The report says so
  instead of silently skipping them.
- **Nothing is uploaded.** The check, the report and the download all happen in the browser.
  Results live in `chrome.storage.session`, which is in memory and cleared when the browser closes.
  Settings (WCAG version, level, best practices) are in `chrome.storage.local`.
- **Side panel, not a popup**: a popup closes when you click the page, so you couldn't look at
  the outlined problem and the explanation together. The panel stays open beside the page.
- **The outline doesn't change the page's styles**: a separate box is drawn on top, follows the
  element while scrolling, and disappears after 6 seconds. It respects "reduce motion".
- **One panel per window.** The icon click leaves a request with its window id. Found by the
  end-to-end test: without it, a panel in another window could take the request.
- **The panel is accessible itself:** real headings; focus moves to the results when a check
  finishes; a polite live region announces progress and results; severity is a word, never colour
  alone; buttons are at least 36px tall; dark mode follows the system. The end-to-end test runs axe
  (WCAG 2.2 AA) on the panel, with every problem opened, in light AND dark mode, and requires zero
  violations.
- **Tests:** `cd extension && npm run test:e2e` builds a test copy (`CA_E2E=1`, into
  `.output-e2e`, never published) that may also read `http://127.0.0.1`, because a test can't
  click the toolbar icon. It loads the real extension in Chromium, checks
  `test/fixtures/bad-page.html` (planted problems, including one inside shadow DOM), outlines a
  problem on the page, downloads the report, checks the "can't read this page" message, and runs
  the accessibility check on the panel.
- **Publishing (not done yet):** the Chrome Web Store charges a one-time $5 developer fee. `npm run zip`
  makes the upload file. The listing needs screenshots, a privacy section (we collect nothing) and a
  short reason for each permission. The reasons are in the comments in `wxt.config.ts`.

### Step 10 addendum: testing on real sites (2026-11-17)

- **Real-site test** (`extension/tests/real-sites.test.ts`, opt-in, needs the internet): checks 10
  sites (W3C's bad/fixed demos, GOV.UK, Wikipedia, GitHub, BBC News, YouTube, react.dev, Amazon,
  MDN), presses every "Show on page", downloads the report, and compares with the website scanner.
  Result: the same score as the website scanner on all of them except Amazon, which shows
  automated browsers a robot check. Every outline found its element, with no panel errors and 1 to 2
  seconds per check.
- **Huge pages are slow because of one axe rule.** A page with 1,500 form fields took about 25 s, and
  23 s of that was axe's `target-size` rule (WCAG 2.2, 2.5.8 AA), which compares every pair of
  controls. The website scanner has the same cost. We keep the rule (it's a real AA requirement);
  after 5 seconds the panel says the page is big and may take up to a minute, so it doesn't look
  stuck.
- **Fixes the tests found:** pressing the icon twice no longer starts two checks; a panel opened as
  an ordinary tab never tries to check itself.
- **The real build's permissions are tested** (`tests/permissions.test.ts`): no host permissions in
  the manifest, and without an icon click the panel refuses to read the page and explains why.
  Chrome's own pages give their own explanation.

## Fix guides as full articles, "how to pronounce WCAG", layout shift (2026-11-26)

Prompted by Search Console (people paste error messages into Google, and /rules pages already rank
for some) and Cloudflare (10% of loads on report pages had a "poor" layout shift score).

**1. Fix guide pages: 37 short guides became 72 full articles.**
- **Built:** `src/data/ruleArticles/` (one file per topic: buttons, images and forms, structure,
  ARIA, targets/media/tables). Each article has: the message as Lighthouse prints it, what it means,
  who it affects, how to find it, step-by-step fix, before/after code, common mistakes, related
  guides. The page `/rules/<id>` shows the article; the scan report still uses the short guides in
  `fixes.ts`, so the report and the extension stay small.
- **35 new rule pages**, for rules the scanner already ran but had no guide for: heading-order,
  the landmark rules, bypass, skip-link, page-has-heading-one, aria-roles, aria-prohibited-attr,
  aria-conditional-attr, aria-allowed-role, aria-deprecated-role, aria-hidden-body, the ARIA
  dialog/tooltip/progressbar/toggle name rules, input-button-name, image-redundant-alt, object-alt,
  label-content-name-mismatch, form-field-multiple-labels, summary-name, dlitem, tabindex,
  accesskeys, meta-refresh, frame-title-unique, empty-table-header. Each also got a short guide in
  `fixes.ts`, so reports now explain them too.
- **Headings use the exact Lighthouse wording** ("Buttons do not have an accessible name"), copied
  from Lighthouse's own English message file, because that is what people paste. A box shows the
  axe wording too. Exceptions: aria-required-children and nested-interactive keep axe's wording
  as the heading, because those pages already rank for it. Alternative: axe's wording everywhere.
  Not done: Lighthouse/PageSpeed is where most site owners see these messages.
- **Accuracy:** every claim about what a rule flags was checked against the axe-core 4.14.0 code
  we run (some surprises, now written down: the `label` rule accepts a placeholder; a button inside
  a link is not "nested-interactive"; duplicate-id-aria and video-caption are only ever "needs
  review"; landmark-complementary-is-top-level is deprecated, so it has no page). Every before/after
  example was run through axe: the "before" fails, the "after" passes (CSS-only examples excepted).
  Lighthouse 12 removed the old "Tap targets are not sized appropriately" check (48 px); the
  target-size page explains the difference from WCAG's 24 px.
- **Tests:** every rule page has an article, titles fit in 60 characters and are unique,
  descriptions are under 160, related links point at real pages.

**2. "How do you pronounce WCAG?"** Searchers landed on 3.1.6 Pronunciation (a criterion about
words in your content). The `/wcag` page now has a short "About WCAG" section: pronunciation
("wuh-kag", or the letters spelled out; both are common, and we found no official W3C
pronunciation), what it stands for, and the current version (2.2, 5 October 2023, updated
December 2024; 3.0 is a working draft, checked on w3.org on 2026-11-26), with FAQPage data. The
3.1.6 page answers in one line and links there. Alternative: a separate page. Not done: three
short answers fit the WCAG overview, and a new thin page would compete with it.

**3. Layout shift.** Measured with a PerformanceObserver in headless Chrome on a local production
build, at 390 and 1280 px. Two causes found and fixed:
- **The progress box was short, so the footer showed under it.** When the report replaced the box,
  the footer jumped out of view: 0.26 (phone) and 0.24 (desktop), the "poor" range. Fix: the
  progress screen is at least as tall as the window, so the footer starts below it. After: 0.
- **Screenshots in the report had no size**, so each one pushed the text below it down as it
  loaded (seen when opening a report at a problem, e.g. from a site report's links: 0.25). Fix:
  each `<img>` gets its real width and height, read from the PNG header (saved with new scans,
  read from the file for old ones). After: 0.
- Plain page loads (home, methodology, finished reports, site report) measured 0 before and
  after. We couldn't reproduce Cloudflare's exact "#main 0.8" locally; it is most likely the
  progress-to-report swap plus image loading on slow phones. Check Cloudflare again in a week.
- Also: the summary table on a report scrolls sideways on phones, so it's now a focusable,
  labelled region (axe's scrollable-region-focusable rule found it on our own report page).

**Housekeeping:** `.gitignore` said `data/`, which also hid `src/data/`, so `manualTests.ts` was
never committed (deploys worked because rsync copies the folder). It now ignores only `/data/`.
