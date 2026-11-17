# Check Accessibility: browser extension

Checks the page open in your browser against WCAG, with the same rules, score and fix guides as
[checkaccessibility.org](https://checkaccessibility.org). Works on pages behind a login. Nothing
is uploaded. Why it's built this way: `../DECISIONS.md`, step 10.

## Try it

```sh
npm install
npm run build
```

Then in Chrome: go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and
choose `extension/.output/chrome-mv3`. Pin the icon, open any website, and click it (or press
Alt+Shift+A).

While working on it, `npm run dev` opens a separate Chrome window with the extension loaded and
reloads it whenever you save.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development Chrome window, reloads on save |
| `npm run build` | Production build in `.output/chrome-mv3` |
| `npm run zip` | The `.zip` to upload to the Chrome Web Store |
| `npm run test:e2e` | Loads the real extension in Chromium and tests it |
| `npm run typecheck` | TypeScript check |
| `npm run build:firefox` | Firefox build (side panel support not done yet) |

## Where things are

- `entrypoints/background.ts`: reacts to the icon click (opens the panel, asks it to check the tab)
- `entrypoints/sidepanel/`: the panel (React)
- `lib/inPage.ts`: code that runs inside the checked page (run axe, find and outline elements)
- `lib/scan.ts`: inject axe, run it, build the report with the website's `src/lib/axeReport.ts`
- `lib/download.ts`, `lib/summary.ts`: full HTML report and plain-text summary
