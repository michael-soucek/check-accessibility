// Plain-English fix guide, keyed by axe-core rule id.
//
// axe tells us WHAT failed. This file adds what a person needs to fix it:
//   - why     : who is affected and how, in plain words
//   - fix     : the steps to take
//   - before/after : a tiny code example
// Rules without an entry fall back to axe's own message and help link.

export type FixGuide = {
  why: string;
  fix: string;
  before?: string;
  after?: string;
};

export const FIXES: Record<string, FixGuide> = {
  "image-alt": {
    why: "Screen readers can't see images. Without alt text they read out nothing or the file name, so blind users miss the content.",
    fix: 'Add an alt attribute that says what the image shows or does. If the image is purely decorative, use an empty alt="" so screen readers skip it.',
    before: '<img src="team.jpg">',
    after: '<img src="team.jpg" alt="Our five-person support team in the office">',
  },
  "input-image-alt": {
    why: "An image used as a button has no name, so screen-reader users don't know what it does.",
    fix: "Add alt text that describes the action, not the picture.",
    before: '<input type="image" src="go.png">',
    after: '<input type="image" src="go.png" alt="Search">',
  },
  "role-img-alt": {
    why: 'An element marked role="img" has no text alternative, so it is silent to screen readers.',
    fix: "Add an aria-label (or aria-labelledby) describing the image.",
    before: '<div role="img" class="chart"></div>',
    after: '<div role="img" class="chart" aria-label="Sales rose 20% from 2024 to 2025"></div>',
  },
  "svg-img-alt": {
    why: "This SVG is announced as an image but has no name.",
    fix: "Add a <title> as the first child of the SVG, or an aria-label.",
    before: '<svg role="img">…</svg>',
    after: '<svg role="img" aria-label="Company logo">…</svg>',
  },
  "color-contrast": {
    why: "Text without enough contrast against its background is hard or impossible to read for people with low vision, colour blindness, or anyone on a phone in sunlight.",
    fix: "Darken the text (or lighten the background) until the ratio reaches 4.5:1 for normal text or 3:1 for large text. The suggested colour below is the closest one that passes.",
  },
  "link-name": {
    why: 'Screen readers announce this link as just "link", so users can\'t tell where it goes. This usually happens with icon-only links.',
    fix: "Give the link visible text, or an aria-label if it's an icon. If it wraps an image, give the image alt text.",
    before: '<a href="/cart"><svg>…</svg></a>',
    after: '<a href="/cart" aria-label="Shopping cart"><svg aria-hidden="true">…</svg></a>',
  },
  "button-name": {
    why: 'Screen readers announce this as just "button", so users don\'t know what it does. Common with icon buttons.',
    fix: "Put text inside the button, or add an aria-label for icon-only buttons.",
    before: '<button><svg>…</svg></button>',
    after: '<button aria-label="Close menu"><svg aria-hidden="true">…</svg></button>',
  },
  label: {
    why: "This form field has no label, so screen-reader users hear \"edit text\" with no idea what to type. Placeholder text is not a label: it disappears and isn't reliably announced.",
    fix: "Connect a visible <label> to the field with for/id (or wrap the field in the label).",
    before: '<input type="email" placeholder="Email">',
    after: '<label for="email">Email</label>\n<input type="email" id="email">',
  },
  "select-name": {
    why: "This dropdown has no label, so screen-reader users don't know what they are choosing.",
    fix: "Add a <label> connected to the select with for/id.",
    before: "<select>…</select>",
    after: '<label for="country">Country</label>\n<select id="country">…</select>',
  },
  "aria-input-field-name": {
    why: "A custom input (built with ARIA roles) has no name, so it is announced without any description.",
    fix: "Add aria-label or aria-labelledby pointing at visible label text.",
  },
  "aria-command-name": {
    why: 'A custom button/link/menu item (built with ARIA roles) has no name, so it is announced as just its role.',
    fix: "Add visible text inside it, or an aria-label.",
  },
  "html-has-lang": {
    why: "Without a page language, screen readers guess which voice and pronunciation to use, and often read the page in the wrong accent or language.",
    fix: "Add a lang attribute to the <html> element.",
    before: "<html>",
    after: '<html lang="en">',
  },
  "html-lang-valid": {
    why: "The page language code isn't a real language code, so screen readers can't use it.",
    fix: 'Use a valid BCP 47 code such as "en", "en-GB", "de" or "hu".',
    before: '<html lang="english">',
    after: '<html lang="en">',
  },
  "valid-lang": {
    why: "A lang attribute on part of the page has an invalid language code.",
    fix: 'Use a valid code such as "fr" or "es" on that element.',
  },
  "document-title": {
    why: "The page has no <title>. It is the first thing screen readers announce and what shows in browser tabs and search results.",
    fix: "Add a short, unique title that describes the page.",
    before: "<head>…</head>",
    after: "<head><title>Pricing | Acme</title>…</head>",
  },
  "frame-title": {
    why: "This iframe has no title, so screen-reader users don't know what the embedded content is (a map, a video, a form…).",
    fix: "Add a title attribute describing the iframe's content.",
    before: '<iframe src="https://www.youtube.com/embed/…"></iframe>',
    after: '<iframe src="https://www.youtube.com/embed/…" title="Product demo video"></iframe>',
  },
  "target-size": {
    why: "This clickable element is smaller than 24 by 24 pixels and too close to others. People with tremors or limited dexterity, and anyone on a phone, will miss it or hit the wrong thing.",
    fix: "Make the clickable area at least 24×24px (padding counts), or leave enough space around it.",
    before: "a.icon { width: 16px; height: 16px; }",
    after: "a.icon { min-width: 24px; min-height: 24px; padding: 4px; }",
  },
  "link-in-text-block": {
    why: "This link is only distinguishable from surrounding text by colour. Colour-blind users can't see that it's a link.",
    fix: "Underline links inside paragraphs (or give them another non-colour cue).",
    before: "p a { text-decoration: none; }",
    after: "p a { text-decoration: underline; }",
  },
  list: {
    why: "A list contains things other than list items, so screen readers announce the wrong number of items or break the list up.",
    fix: "Only put <li> (or <script>/<template>) directly inside <ul> and <ol>.",
    before: "<ul><div>Item</div></ul>",
    after: "<ul><li>Item</li></ul>",
  },
  listitem: {
    why: "An <li> isn't inside a <ul> or <ol>, so it isn't announced as part of a list.",
    fix: "Wrap list items in a <ul> or <ol>.",
  },
  "aria-allowed-attr": {
    why: "An ARIA attribute is used on an element that doesn't support it, so assistive technology may ignore or misread it.",
    fix: "Remove the attribute, or change the element/role to one that supports it.",
  },
  "aria-required-attr": {
    why: "An ARIA role is missing an attribute it needs (e.g. a checkbox role without aria-checked), so its state isn't announced.",
    fix: "Add the required attribute and keep it updated with JavaScript.",
    before: '<div role="checkbox">Subscribe</div>',
    after: '<div role="checkbox" aria-checked="false" tabindex="0">Subscribe</div>',
  },
  "aria-valid-attr-value": {
    why: "An ARIA attribute has an invalid value (e.g. aria-expanded=\"yes\"), so it's ignored or misread.",
    fix: 'Use an allowed value (aria-expanded takes "true" or "false"; id references must point at real ids).',
  },
  "aria-valid-attr": {
    why: "An attribute starting with aria- isn't a real ARIA attribute (usually a typo), so it does nothing.",
    fix: "Fix the spelling (e.g. aria-labelledby, not aria-labeledby).",
  },
  "aria-hidden-focus": {
    why: 'Something hidden from screen readers with aria-hidden="true" can still be reached with the Tab key, so keyboard users land on an element that is announced as nothing.',
    fix: 'Remove aria-hidden, or make the content inside unfocusable (tabindex="-1" or the inert attribute).',
  },
  "aria-required-children": {
    why: "An ARIA role needs specific children (e.g. a list role needs listitems), and they are missing.",
    fix: "Add the required child roles, or use native HTML elements instead.",
  },
  "aria-required-parent": {
    why: "An ARIA role must sit inside a specific parent role (e.g. a tab inside a tablist).",
    fix: "Wrap it in the required parent role.",
  },
  "nested-interactive": {
    why: "A control is inside another control whose content is read as one thing (e.g. a link inside a button, or a close button inside a tab). Screen readers announce only the outer one, so the inner control can't be found, and keyboard behaviour breaks.",
    fix: "Separate them so no interactive element contains another.",
  },
  "scrollable-region-focusable": {
    why: "This area scrolls, but keyboard users can't reach it to scroll it.",
    fix: 'Add tabindex="0" (and an accessible name) to the scrollable container, or make sure it contains a focusable element.',
  },
  "meta-viewport": {
    why: "The page blocks pinch-zoom (user-scalable=no or maximum-scale=1), so people with low vision can't enlarge the text on mobile.",
    fix: "Remove user-scalable=no and maximum-scale from the viewport tag.",
    before: '<meta name="viewport" content="width=device-width, maximum-scale=1, user-scalable=no">',
    after: '<meta name="viewport" content="width=device-width, initial-scale=1">',
  },
  "video-caption": {
    why: "This video has no captions, so deaf and hard-of-hearing users miss the audio.",
    fix: 'Add a captions track: <track kind="captions" src="captions.vtt" srclang="en">.',
  },
  "duplicate-id-aria": {
    why: "Two elements share an id that ARIA or a label points to, so the label or description may attach to the wrong element. (axe asks a person to confirm this one rather than failing it outright.)",
    fix: "Make every id unique on the page.",
  },
  "autocomplete-valid": {
    why: "The autocomplete value is wrong, so browsers and assistive tools can't auto-fill this field (which helps people with memory or motor impairments).",
    fix: 'Use a standard token, e.g. autocomplete="email", "given-name", "tel".',
  },
  "empty-heading": {
    why: "A heading has no text, so screen-reader users who navigate by headings hit a blank stop.",
    fix: "Add text to the heading or remove the empty heading element.",
  },
  "definition-list": {
    why: "A <dl> contains elements other than <dt>/<dd> groups, so it is announced incorrectly.",
    fix: "Only use <dt> and <dd> (optionally wrapped in <div>) inside <dl>.",
  },
  "th-has-data-cells": {
    why: "A table header doesn't describe any cells, which confuses screen-reader table navigation.",
    fix: "Make sure every <th> labels real data cells, or change it to <td>.",
  },
  "td-headers-attr": {
    why: "A table cell's headers attribute points at headers that don't exist in the table.",
    fix: "Point headers at the ids of real <th> cells in the same table.",
  },
  // Added 2026-11-26 with the long fix guide pages.
  "object-alt": {
    why: "An embedded <object> (a PDF, a Flash-era player, an SVG file) has no text alternative, so screen-reader users don't know what it is.",
    fix: 'Add an aria-label or title that says what the object contains, or role="presentation" if it is purely decorative.',
    before: '<object data="floorplan.svg" type="image/svg+xml"></object>',
    after: '<object data="floorplan.svg" type="image/svg+xml" aria-label="Floor plan of the ground floor"></object>',
  },
  "image-redundant-alt": {
    why: "The image's alt text repeats the text right next to it, so screen-reader users hear the same words twice.",
    fix: 'If the text beside the image already says it, give the image alt="" so it is skipped.',
    before: '<a href="/shoes"><img src="shoes.jpg" alt="Shoes"> Shoes</a>',
    after: '<a href="/shoes"><img src="shoes.jpg" alt=""> Shoes</a>',
  },
  "input-button-name": {
    why: 'An <input type="button">, "submit" or "reset" has no text, so screen readers announce just "button".',
    fix: "Give it a value attribute with the words it should show and say.",
    before: '<input type="submit" value="">',
    after: '<input type="submit" value="Send message">',
  },
  "form-field-multiple-labels": {
    why: "A form field has more than one <label>. Screen readers and browsers handle this differently, so some people hear only one label, or the wrong one.",
    fix: "Use one label per field. Put extra information in a hint connected with aria-describedby.",
    before: '<label for="pw">Password</label>\n<input id="pw" type="password">\n<label for="pw">At least 12 characters</label>',
    after: '<label for="pw">Password</label>\n<input id="pw" type="password" aria-describedby="pw-hint">\n<p id="pw-hint">At least 12 characters</p>',
  },
  "label-content-name-mismatch": {
    why: "The control's visible text isn't part of its accessible name (usually an aria-label replaced it). Voice-control users say what they see, and nothing happens.",
    fix: "Make the aria-label start with the visible text, or remove the aria-label so the visible text is the name.",
    before: '<button aria-label="Submit form">Send</button>',
    after: "<button>Send</button>",
  },
  "aria-toggle-field-name": {
    why: 'A custom checkbox, radio button, switch or option (built with ARIA roles) has no name, so it is announced as just "checkbox" or "switch".',
    fix: "Put visible text inside it, or point aria-labelledby at its visible label.",
    before: '<div role="switch" aria-checked="false" tabindex="0"></div> Dark mode',
    after: '<div role="switch" aria-checked="false" tabindex="0" aria-labelledby="dm"></div>\n<span id="dm">Dark mode</span>',
  },
  "summary-name": {
    why: 'The <summary> that opens a <details> section has no text, so screen readers announce only "disclosure triangle" or "button".',
    fix: "Put words inside the <summary> that say what the section contains.",
    before: '<details>\n  <summary><svg>…</svg></summary>\n  …\n</details>',
    after: '<details>\n  <summary>Shipping costs</summary>\n  …\n</details>',
  },
  "heading-order": {
    why: "A heading skips one or more levels (an <h2> followed by an <h4>), so screen-reader users who move through the page by headings think they missed a section.",
    fix: "Use the next level down for a sub-section (h2, then h3). Change how a heading looks with CSS, not by picking a different level.",
    before: "<h2>Pricing</h2>\n<h4>Monthly plans</h4>",
    after: "<h2>Pricing</h2>\n<h3>Monthly plans</h3>",
  },
  "page-has-heading-one": {
    why: "The page has no level-one heading, so screen-reader users can't jump straight to the start of the main content or hear what the page is about.",
    fix: "Add one <h1> at the start of the main content that says what the page is.",
    before: '<div class="page-title">Contact us</div>',
    after: "<h1>Contact us</h1>",
  },
  bypass: {
    why: "Keyboard and screen-reader users have no quick way past the menu and header, so they must go through every link on every page before reaching the content.",
    fix: "Wrap the content in a <main> element, use real headings, and add a “Skip to main content” link as the first thing on the page.",
    before: '<div class="content">…</div>',
    after: '<a href="#main" class="skip">Skip to main content</a>\n…\n<main id="main">…</main>',
  },
  "skip-link": {
    why: "A skip link points at an id that doesn't exist on the page, so pressing it does nothing and keyboard users are stuck going through the menu.",
    fix: "Give the element the link points to a matching id (usually your <main>).",
    before: '<a href="#content" class="skip">Skip to content</a>\n<main>…</main>',
    after: '<a href="#content" class="skip">Skip to content</a>\n<main id="content">…</main>',
  },
  region: {
    why: "Some content sits outside every landmark (header, nav, main, footer), so screen-reader users who move by landmarks can skip right past it.",
    fix: "Put all visible content inside a landmark: the site header in <header>, menus in <nav>, the page content in <main>, the footer in <footer>.",
    before: '<div class="promo">Free shipping this week</div>\n<main>…</main>',
    after: '<main>\n  <p class="promo">Free shipping this week</p>\n  …\n</main>',
  },
  "landmark-one-main": {
    why: "The page has no main landmark, so screen-reader users can't jump straight to the content.",
    fix: "Wrap the page's main content in one <main> element.",
    before: '<div id="content">…</div>',
    after: '<main id="content">…</main>',
  },
  "landmark-unique": {
    why: "Two landmarks of the same kind have the same name (or none), so screen-reader users can't tell them apart in the landmarks list.",
    fix: "Give each one a distinct aria-label, e.g. two <nav> elements labelled “Main” and “Footer”.",
    before: "<nav>…</nav>\n<nav>…</nav>",
    after: '<nav aria-label="Main">…</nav>\n<nav aria-label="Footer">…</nav>',
  },
  "landmark-no-duplicate-main": {
    why: "The page has more than one main landmark, so “jump to main content” can land on the wrong one.",
    fix: "Keep one <main> per page; use <section> or <article> for the other parts.",
    before: "<main>Article</main>\n<main>Comments</main>",
    after: "<main>\n  <article>Article</article>\n  <section aria-label=\"Comments\">Comments</section>\n</main>",
  },
  "landmark-no-duplicate-banner": {
    why: "The page has more than one banner (site header) landmark, so screen-reader users can't tell which is the real site header.",
    fix: "Keep one top-level <header> for the site; move the others inside <main>, <article> or <section>, or make them a <div>.",
    before: '<header>Site logo and menu</header>\n<header>Page intro</header>',
    after: '<header>Site logo and menu</header>\n<main>\n  <header>Page intro</header>\n</main>',
  },
  "landmark-no-duplicate-contentinfo": {
    why: "The page has more than one contentinfo (site footer) landmark, which confuses screen-reader users looking for the footer.",
    fix: "Keep one top-level <footer>; put the others inside <main>, <article> or <section>, or make them a <div>.",
    before: "<footer>Newsletter</footer>\n<footer>© 2026 Acme</footer>",
    after: "<footer>\n  <div>Newsletter</div>\n  <p>© 2026 Acme</p>\n</footer>",
  },
  "landmark-main-is-top-level": {
    why: "The main landmark is nested inside another landmark, which makes the page outline confusing for screen-reader users.",
    fix: "Move <main> out so it sits directly in the page body, next to the header and footer, not inside them.",
    before: "<header>\n  …\n  <main>…</main>\n</header>",
    after: "<header>…</header>\n<main>…</main>",
  },
  "landmark-banner-is-top-level": {
    why: "The site header (banner) is nested inside another landmark, so screen readers present a confusing page outline.",
    fix: "Move the site <header> out so it sits directly in the page body, or remove role=\"banner\" from the inner one.",
    before: '<div role="main">\n  <div role="banner">Logo</div>\n</div>',
    after: '<header>Logo</header>\n<main>…</main>',
  },
  "landmark-contentinfo-is-top-level": {
    why: "The site footer (contentinfo) is nested inside another landmark, so screen readers present a confusing page outline.",
    fix: "Move the site <footer> out of <main> (or the other landmark) so it sits directly in the page body.",
    before: '<main>\n  …\n  <div role="contentinfo">© 2026 Acme</div>\n</main>',
    after: "<main>…</main>\n<footer>© 2026 Acme</footer>",
  },
  "aria-hidden-body": {
    why: 'aria-hidden="true" is on the <body>, which hides the whole page from screen readers even though it looks normal.',
    fix: "Remove aria-hidden from the <body>. To hide the page behind a dialog, use <dialog> with showModal(), or put inert on the page wrapper only.",
    before: '<body aria-hidden="true">',
    after: "<body>",
  },
  "aria-roles": {
    why: "The role attribute uses a name that isn't a real ARIA role (often a typo or an invented name), so browsers ignore it and the element isn't announced as intended.",
    fix: "Use a valid role (button, navigation, dialog…), or better, the native HTML element and no role.",
    before: '<div role="btn">Save</div>',
    after: '<button type="button">Save</button>',
  },
  "aria-prohibited-attr": {
    why: "aria-label or aria-labelledby is on an element that can't be named (a plain div, span or paragraph), so screen readers ignore it or read it instead of the content.",
    fix: "Make the extra words real (visible or visually hidden) text, or give the element a role that can be named, such as role=\"img\" for a chart.",
    before: '<div class="chart" aria-label="Sales rose 20%"></div>',
    after: '<div class="chart" role="img" aria-label="Sales rose 20%"></div>',
  },
  "aria-conditional-attr": {
    why: "An ARIA attribute is used where its role doesn't allow it: aria-checked contradicting a real checkbox, or tree attributes like aria-expanded on a plain table row.",
    fix: "Remove aria-checked from native checkboxes and radios (use checked). Remove aria-expanded/aria-level from table rows unless the table is a treegrid.",
    before: '<input type="checkbox" aria-checked="true">',
    after: '<input type="checkbox" checked>',
  },
  "aria-allowed-role": {
    why: "The role conflicts with the HTML element it's on (for example a heading made into a button), so the element's real meaning is lost or behaves inconsistently.",
    fix: "Use the element that matches what it does (a <button> inside the heading), or remove the role.",
    before: '<h2 role="button" tabindex="0">Delivery</h2>',
    after: '<h2><button type="button" aria-expanded="false">Delivery</button></h2>',
  },
  "aria-deprecated-role": {
    why: "The element uses an ARIA role that has been retired (directory, doc-biblioentry, doc-endnote), and support for it is fading.",
    fix: "Use a list instead: a <ul>/<ol>, or role=\"list\" with role=\"listitem\" children.",
    before: '<div role="directory">…</div>',
    after: "<ul>…</ul>",
  },
  "aria-dialog-name": {
    why: 'A dialog has no name, so screen readers announce just "dialog" and users don\'t know what opened.',
    fix: "Point aria-labelledby at the dialog's heading, or add an aria-label.",
    before: '<div role="dialog"><h2>Get our newsletter</h2>…</div>',
    after: '<div role="dialog" aria-labelledby="nl-title"><h2 id="nl-title">Get our newsletter</h2>…</div>',
  },
  "aria-tooltip-name": {
    why: 'A role="tooltip" element has no text or name, so there is nothing for screen readers to read.',
    fix: "Put the tooltip's words inside it as real text, and connect it to its control with aria-describedby.",
    before: '<div role="tooltip" id="tip"></div>',
    after: '<div role="tooltip" id="tip">Copies the link</div>',
  },
  "aria-progressbar-name": {
    why: 'A progress bar has no name, so screen readers say "progress bar, 40%" without saying what is loading.',
    fix: "Add aria-label, or aria-labelledby pointing at visible text. Text inside the bar doesn't count as its name.",
    before: '<div role="progressbar" aria-valuenow="40"></div>',
    after: '<div role="progressbar" aria-valuenow="40" aria-label="Upload progress"></div>',
  },
  "meta-refresh": {
    why: "The page reloads or redirects itself on a timer. Screen-reader users lose their place, and slow readers may not finish before the page changes.",
    fix: 'Use a server-side redirect (301) for moved pages, or a redirect with delay 0. Update changing content with JavaScript instead of reloading the page.',
    before: '<meta http-equiv="refresh" content="5; url=/new-page">',
    after: "<!-- Server: 301 redirect from /old-page to /new-page -->",
  },
  tabindex: {
    why: "A tabindex above 0 makes this element come first when people press Tab, so the keyboard order no longer follows the page.",
    fix: 'Use tabindex="0" (or remove tabindex from links, buttons and fields) and put the HTML in the order you want it read.',
    before: '<input type="search" tabindex="1">',
    after: '<input type="search">',
  },
  accesskeys: {
    why: "Two or more elements use the same accesskey shortcut, so the key goes to the wrong place or does nothing.",
    fix: "Give each element a different accesskey, or remove access keys (they often clash with browser and screen-reader shortcuts).",
    before: '<a href="/" accesskey="h">Home</a>\n<a href="/help" accesskey="h">Help</a>',
    after: '<a href="/">Home</a>\n<a href="/help">Help</a>',
  },
  "frame-title-unique": {
    why: "Two frames have the same title, so screen-reader users can't tell them apart.",
    fix: "Give every iframe a title that names its own content.",
    before: '<iframe title="YouTube video player" …></iframe>\n<iframe title="YouTube video player" …></iframe>',
    after: '<iframe title="Video: product tour" …></iframe>\n<iframe title="Video: returns" …></iframe>',
  },
  dlitem: {
    why: "A <dt> or <dd> isn't inside a <dl>, so the term and its description aren't announced as a pair.",
    fix: "Wrap <dt>/<dd> pairs in a <dl> (a <div> around each pair inside the <dl> is fine).",
    before: '<div><dt>Size</dt><dd>Medium</dd></div>',
    after: '<dl><dt>Size</dt><dd>Medium</dd></dl>',
  },
  "empty-table-header": {
    why: "A table header cell has no visible text, so its column or row has no label for screen-reader users.",
    fix: "Add header text (it can be visually hidden), or make the cell a <td> if it isn't a header.",
    before: "<tr><th></th><th>Name</th></tr>",
    after: "<tr><td></td><th scope=\"col\">Name</th></tr>",
  },
};

export function fixFor(ruleId: string): FixGuide | undefined {
  return FIXES[ruleId];
}
