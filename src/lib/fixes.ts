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
    why: "A clickable element is inside another clickable element (e.g. a button in a link). Screen readers often announce only one of them and keyboard behaviour breaks.",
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
    why: "Two elements share an id that ARIA or a label points to, so the label or description may attach to the wrong element.",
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
};

export function fixFor(ruleId: string): FixGuide | undefined {
  return FIXES[ruleId];
}
