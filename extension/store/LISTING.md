# Chrome Web Store listing: Check Accessibility

Everything the developer dashboard asks for, in the order it asks. Upload file:
`extension/.output/checkaccessibility-extension-1.0.0-chrome.zip` (made by `npm run zip`).
Images: `extension/store/images/` (made by `tests/store-images.test.ts` from the real extension).

---

## Store listing tab

**Item name** (comes from the zip): Check Accessibility

**Summary** (comes from the zip, max 132 characters):
Check the page you're on against WCAG, right in your browser. Works on pages behind a login. Nothing is uploaded.

**Description** (paste):

```
Check Accessibility tests the page you're on against the Web Content Accessibility Guidelines (WCAG), right in your browser, and shows you exactly what to fix.

Click the icon (or press Alt+Shift+A) and a side panel opens next to the page with:

• A clear result for WCAG 2.0, 2.1 or 2.2 at Level A, AA or AAA (AA is what most laws require)
• An automated score from 0 to 100, calculated the same documented way every time
• Every problem in plain English: who it affects, why it matters, and how to fix it, with before-and-after code
• "Show on page": scrolls to each problem and outlines it, so you can see exactly which element it is
• Colour contrast problems come with the measured ratio and the closest colour that passes
• "Download full report": a complete, shareable HTML report with the status of every WCAG success criterion
• "Copy summary": plain text to paste into a ticket or an email

WORKS WHERE ONLINE CHECKERS CAN'T
Because it runs in your own browser, it checks pages behind a login, shopping carts, dashboards, staging sites and pages that block automated tools.

PRIVATE BY DESIGN
• It can only read a tab after you click its icon on that tab. It never sees your other tabs or your browsing.
• The check runs on your computer. No page content, address or result is sent anywhere.
• No account, no tracking, no ads.

HONEST ABOUT WHAT AUTOMATION CAN DO
Automated tests find many problems, but not all of them: no tool can tell whether alt text is meaningful or whether a page works with a keyboard. The extension never claims a page "conforms". It points you to a free manual checklist on checkaccessibility.org for the rest.

Uses axe-core, the open-source accessibility engine, with the same rules, score and fix guides as checkaccessibility.org.

The side panel itself is tested against WCAG 2.2 AA, in light and dark mode.
```

**Category:** Developer Tools

**Language:** English

**Graphic assets**
- Store icon (128×128): `extension/public/icon/128.png`
- Screenshots (1280×800), in this order:
  1. `images/1-results.png`: results and an outlined problem
  2. `images/2-fix.png`: how to fix it, with a passing colour
  3. `images/3-dark.png`: dark mode
- Small promo tile (440×280): `images/promo-small-440x280.png`
- Marquee promo tile (1400×560, optional): `images/promo-marquee-1400x560.png`

**Official URL:** checkaccessibility.org (only selectable once the domain is verified in Search Console under the same Google account; otherwise leave empty)
**Homepage URL:** https://checkaccessibility.org
**Support URL:** https://checkaccessibility.org/contact

---

## Privacy tab

**Single purpose** (paste):
Checks the web page in the current tab for accessibility problems against WCAG and shows each problem, where it is on the page, and how to fix it.

**Permission justifications** (paste each):

- **activeTab:** Lets the extension read only the tab where the person clicks its icon or presses its shortcut, so it can check that page for accessibility problems. It has no access to any other tab or site.
- **scripting:** Injects the bundled accessibility engine (axe-core) into the tab the person chose, runs the check there, and outlines a problem on the page when they press "Show on page".
- **sidePanel:** Shows the results in Chrome's side panel next to the page, so people can read a problem and see it outlined on the page at the same time.
- **storage:** Keeps the last result for each tab in session storage (cleared when the browser closes) and remembers the person's settings (WCAG version and level) in local storage. Nothing is sent anywhere.

**Are you using remote code?** No, I am not using remote code.
(All code, including axe-core, is in the package. Nothing is downloaded or evaluated at run time.)

**Data usage:** tick **none** of the data types. The extension collects no user data.

**Certifications** (tick all three):
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** https://checkaccessibility.org/privacy#extension

---

## Distribution tab

- **Payments:** Free of charge
- **Visibility:** Public
- **Regions:** All regions

---

## Account (one time, before the first upload)

- Register at the Chrome Web Store Developer Dashboard with a Google account; pay the one-time US$5 fee.
- Trader declaration: a free tool with no sales can be declared **non-trader**. Declaring trader
  means a contact address, email and phone appear publicly on the listing (EU law).
- Add a contact email for the developer account and verify it.

## After approval

- Add an "Add to Chrome" link on checkaccessibility.org (an /extension page and a line on the home page).
- Optional, free: submit the same zip to Microsoft Edge Add-ons.
