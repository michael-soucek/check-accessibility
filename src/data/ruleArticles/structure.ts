// Fix guide articles: headings, landmarks, skip links, page language and title.
import type { RuleArticle } from "./types";

export const ARTICLES_STRUCTURE: Record<string, RuleArticle> = {
  "heading-order": {
    title: "Heading Elements Not in Sequentially-Descending Order: Fix",
    description:
      "What “Heading elements are not in a sequentially-descending order” means, why skipped heading levels confuse screen-reader users, and how to fix them.",
    h1: "Heading elements are not in a sequentially-descending order",
    lighthouse: "Heading elements are not in a sequentially-descending order",
    meaning: [
      "Headings `<h1>` to `<h6>` work like the outline of a document: an `<h2>` starts a section, an `<h3>` starts a sub-section inside it, and so on. This message means that somewhere on the page a heading goes down more than one level at once, for example an `<h2>` followed directly by an `<h4>`, with no `<h3>` in between.",
      "The check compares each heading with the one just before it. Going down one level is fine, going back up any number of levels is fine (an `<h4>` followed by an `<h2>` starts a new section), and the first heading on the page can be any level. Only a jump downwards of two or more levels is flagged.",
      "It usually happens because a level was picked for its size: the designer wanted smaller text, so someone used an `<h4>` or `<h5>`.",
    ],
    who: [
      "Many screen-reader users read a page by listing or jumping between its headings, and use the levels to understand which parts belong together. A skipped level makes them think a section is missing or that they jumped past something.",
      "This is a best practice, not a WCAG failure on its own: WCAG doesn’t require levels to be consecutive. But headings that don’t reflect the real structure can fail 1.3.1 Info and Relationships, and a tidy outline is the simplest way to stay clear of that.",
    ],
    find: [
      "Run the checker: the report outlines each heading that jumps too far and names the heading before it.",
      "Or use a browser extension or bookmarklet that lists headings, and look for a jump such as h2 → h4.",
      "In Chrome DevTools, search the Elements panel (Ctrl+F or Cmd+F) for `h4`, `h5` and `h6`, and check which heading comes before each one.",
      "Remember headings in shared parts of the page, like a footer or a sidebar widget, which often use `<h4>` or `<h5>` for their small text.",
    ],
    steps: [
      "Write down the page outline: one `<h1>` for the page, `<h2>` for each main section, `<h3>` for parts of a section.",
      "Change each heading that skips a level to the next level down from the heading before it.",
      "If the heading now looks too big, change its look with CSS (a class such as `.small-heading`), not its level.",
      "If the text isn’t really a heading (a tagline, a price, a card’s label), make it a `<p>` or `<span>` with a class instead.",
      "Scan the page again.",
    ],
    examples: [
      {
        label: "A skipped level",
        before: "<h2>Our services</h2>\n<h4>Web design</h4>\n<h4>Hosting</h4>",
        after: "<h2>Our services</h2>\n<h3>Web design</h3>\n<h3>Hosting</h3>",
      },
      {
        label: "Keeping the small look",
        before: '<h5 class="footer-title">Follow us</h5>',
        after: '<h2 class="footer-title">Follow us</h2>\n\n/* CSS */\n.footer-title { font-size: 1rem; }',
      },
    ],
    pitfalls: [
      "Don’t fix the order by turning headings into bold paragraphs. Headings are how screen-reader users move around; removing them makes the page harder to use, not easier.",
      "Headings inside content loaded later (a cookie banner, a chat widget, a modal) count too, in the order they appear in the page’s code.",
      "`role=\"heading\"` without `aria-level` counts as level 2.",
    ],
    related: ["page-has-heading-one", "empty-heading", "bypass"],
  },

  "page-has-heading-one": {
    title: "Page Should Contain a Level-One Heading: How to Fix",
    description:
      "What “Page should contain a level-one heading” means, who it helps, and how to add one <h1> that names the page without changing your design.",
    h1: "Page should contain a level-one heading",
    meaning: [
      "The page has no `<h1>`. The level-one heading is the title of the page’s own content, normally the first thing in the main area: “Contact us”, the product name, the article headline.",
      "The check passes if there is at least one `<h1>` (or an element with `role=\"heading\"` and `aria-level=\"1\"`) that screen readers can reach. A heading hidden with `display: none` or `aria-hidden=\"true\"` doesn’t count. The check is skipped while a modal dialog is open.",
    ],
    who: [
      "Screen-reader users often press a key to jump to the first `<h1>` to skip the header and menu and start reading the content. With no `<h1>`, that shortcut finds nothing, and they have to search for where the content begins.",
      "This is a best practice, not a WCAG requirement. It is cheap to fix and also helps search engines understand the page.",
    ],
    find: [
      "Run the checker: this rule is reported for the whole page, not for one element.",
      "In Chrome DevTools, search the Elements panel for `<h1`. If nothing is found, or it’s inside something hidden, the page has no usable `<h1>`.",
      "Look at what visually acts as the page title: often a `<div>` or `<p>` with a big font, or an `<h2>`.",
    ],
    steps: [
      "Find the text that names this page’s content (not the site name in the header, which is the same on every page).",
      "Make it an `<h1>`. Keep its current class so it looks the same.",
      "If the design has no visible title, add an `<h1>` anyway and, if you really can’t show it, hide it visually with a “visually hidden” class (not `display: none`).",
      "Keep the other headings below it at level 2 and down.",
    ],
    examples: [
      {
        label: "A styled div used as the title",
        before: '<main>\n  <div class="page-title">Pricing</div>\n  <h2>Monthly</h2>',
        after: '<main>\n  <h1 class="page-title">Pricing</h1>\n  <h2>Monthly</h2>',
      },
    ],
    pitfalls: [
      "Making the logo the `<h1>` on every page technically passes, but then every page has the same main heading. The `<h1>` should describe this page.",
      "More than one `<h1>` doesn’t fail this rule, but one per page is the clearest outline.",
    ],
    related: ["heading-order", "empty-heading", "landmark-one-main"],
  },

  "empty-heading": {
    title: "Heading Elements Do Not Contain Content: How to Fix",
    description:
      "What “Heading elements do not contain content” (“Headings should not be empty”) means, why blank headings confuse screen-reader users, and how to fix them.",
    h1: "Heading elements do not contain content",
    lighthouse: "Heading elements do not contain content.",
    meaning: [
      "A heading element (`<h1>` to `<h6>`, or `role=\"heading\"`) has no text a screen reader can read. It might be completely empty, contain only an image without alt text or an icon, or have its text hidden from screen readers.",
      "Empty headings are often left over from a page builder or CMS: a heading block with nothing typed into it, or one used only for spacing or a decorative line.",
    ],
    who: [
      "Screen-reader users who move through a page by headings land on a heading that says nothing, or just “heading level 2”. They can’t tell what section it starts, and may think content failed to load.",
      "This is a best practice in axe-core, not a WCAG failure by itself. A heading that should name a section but doesn’t can fail 2.4.6 Headings and Labels, which a person must judge.",
    ],
    find: [
      "Run the checker: each empty heading is outlined on a screenshot, often as a thin or invisible box.",
      "In Chrome DevTools, inspect the area and check the Accessibility pane: the heading’s “Name” is empty.",
      "Look for headings that contain only an `<img>` with no alt, an `<svg>`, an icon font, `&nbsp;`, or text inside an element with `aria-hidden=\"true\"`.",
    ],
    steps: [
      "If the heading should name a section, type the text into it.",
      "If it contains only an image (such as a logo), give the image alt text that says what the heading would say.",
      "If it’s only there for spacing or a decorative line, delete it and use CSS margin or a border instead.",
      "Delete empty heading blocks left in the CMS.",
    ],
    examples: [
      {
        label: "Used for spacing",
        before: '<h2 class="spacer"></h2>',
        after: '<!-- removed; spacing done in CSS -->\n.section { margin-top: 48px; }',
      },
      {
        label: "Image-only heading",
        before: '<h2><img src="features.png"></h2>',
        after: '<h2><img src="features.png" alt="Features"></h2>',
      },
    ],
    pitfalls: [
      "Hiding the heading text with `display: none` or `visibility: hidden` also hides it from screen readers, so the heading still counts as empty. Use a “visually hidden” class if the text must not show.",
      "An `aria-label` on a heading gives it a name and passes the check, but visible text is better: sighted users benefit from it too.",
    ],
    related: ["heading-order", "page-has-heading-one", "image-alt"],
  },

  bypass: {
    title: "Page Has No Heading, Skip Link, or Landmark Region: Fix",
    description:
      "What “The page does not contain a heading, skip link, or landmark region” means for keyboard users, and how to fix it with <main>, headings and a skip link.",
    h1: "The page does not contain a heading, skip link, or landmark region",
    lighthouse: "The page does not contain a heading, skip link, or landmark region",
    meaning: [
      "WCAG asks that people can skip blocks repeated on every page, like the header and the menu, and get straight to the content. This message means axe found none of the three usual ways to do that on the page: no heading, no link to a spot on the same page (such as a skip link), and no main landmark.",
      "The check is generous: any one of the three is enough to pass. It only runs on pages that have at least one link. So a failure means the page is built entirely from `<div>`s and `<span>`s, which often happens with page builders, single-page apps and old table layouts.",
    ],
    who: [
      "Keyboard users move with the Tab key. Without a way to skip, they press Tab through every menu link, on every page, before reaching the content. For someone using a switch device or a mouth stick, each press takes effort.",
      "Screen-reader users jump by headings or landmarks; with neither, they have to listen to the page from the top.",
    ],
    find: [
      "Run the checker: this rule is reported for the whole page.",
      "In Chrome DevTools, search the Elements panel for `<main`, `<h1`, `<h2` and `href=\"#`. If none are found, this is why.",
      "Press Tab on a fresh page load: if the first thing you reach is a menu link, not a “Skip to content” link, there’s no skip link.",
    ],
    steps: [
      "Wrap the page’s own content in a `<main>` element. This alone passes the check, and screen readers can jump to it.",
      "Mark up the page title and section titles as real headings (`<h1>`, `<h2>`…).",
      "Add a skip link as the first focusable element on the page, pointing at the `<main>`’s id. It can be hidden until it receives keyboard focus.",
      "Use `<header>`, `<nav>` and `<footer>` for the other parts, so the whole page has landmarks.",
    ],
    examples: [
      {
        label: "Div-only page",
        before: '<div class="header">…</div>\n<div class="content">\n  <div class="title">Our menu</div>\n</div>',
        after: '<a class="skip" href="#main">Skip to main content</a>\n<header>…</header>\n<main id="main">\n  <h1>Our menu</h1>\n</main>',
      },
      {
        label: "Skip link that appears on focus",
        before: "/* no skip link */",
        after: ".skip { position: absolute; left: -9999px; }\n.skip:focus { left: 8px; top: 8px; }",
      },
    ],
    pitfalls: [
      "Passing this check doesn’t prove 2.4.1 is met: a page with one heading at the very bottom passes, but doesn’t help anyone skip. Check by pressing Tab yourself.",
      "A skip link must point at an id that exists, or it does nothing (see the skip-link rule).",
    ],
    related: ["skip-link", "landmark-one-main", "region", "page-has-heading-one"],
  },

  "skip-link": {
    title: "Skip Links Are Not Focusable: How to Fix the Target",
    description:
      "What “Skip links are not focusable” (“The skip-link target should exist”) means, and how to point your skip link at a real id so it works.",
    h1: "Skip links are not focusable",
    lighthouse: "Skip links are not focusable.",
    otherMessages: [{ tool: "axe-core wording", message: "The skip-link target should exist and be focusable" }],
    meaning: [
      "A skip link is a link at the top of the page, usually hidden until you press Tab, that jumps past the menu to the content (`<a href=\"#main\">Skip to main content</a>`). Despite Lighthouse’s wording, the check is about where the link goes: it fails when the id after the `#` doesn’t match any element on the page.",
      "axe only checks same-page links that are positioned off screen (the usual way skip links are hidden until focused). If the target exists but is hidden from screen readers, axe can’t decide and asks a person to check.",
      "Typical causes: the template’s skip link says `#content` but the content area’s id is `main`, the id was removed in a redesign, or the target only appears after JavaScript runs.",
    ],
    who: [
      "Keyboard users press the skip link expecting to land on the content, and nothing happens: focus stays at the top, and they still have to Tab through the whole menu. Screen-reader users hear a link that promises a shortcut and doesn’t deliver.",
      "This is a best practice in axe-core. A broken skip link can mean the page has no working way to skip the menu, which WCAG 2.4.1 Bypass Blocks requires (headings or landmarks can also satisfy it).",
    ],
    find: [
      "Run the checker: the report outlines the skip link and shows its `href`.",
      "Load the page, press Tab once, then Enter on the skip link. Press Tab again: if you land on the first menu link instead of something in the content, the skip link is broken.",
      "In DevTools, copy the part after `#` in the link’s `href` and search the Elements panel for `id=\"that-name\"`.",
    ],
    steps: [
      "Decide where the skip link should land: normally the `<main>` element.",
      "Give that element the id the link uses, or change the link’s `href` to match the existing id. Ids are case-sensitive.",
      "Add `tabindex=\"-1\"` to the target if it isn’t focusable itself (a `<main>` isn’t). Current browsers continue Tabbing from the target anyway, but this makes sure focus really moves there in older browsers and some screen readers.",
      "Test with the keyboard: Tab, Enter, then Tab again should reach the first link inside the content.",
    ],
    examples: [
      {
        label: "Mismatched id",
        before: '<a class="skip" href="#content">Skip to content</a>\n…\n<main id="main-content">…</main>',
        after: '<a class="skip" href="#main-content">Skip to content</a>\n…\n<main id="main-content" tabindex="-1">…</main>',
      },
    ],
    pitfalls: [
      "Hiding the skip link with `display: none` makes it unreachable by keyboard. Move it off screen and bring it back on `:focus` instead.",
      "In single-page apps the router may treat `#main` as a route. Make sure the skip link still moves focus there.",
    ],
    related: ["bypass", "landmark-one-main", "region"],
  },

  region: {
    title: "All Page Content Should Be Contained by Landmarks: Fix",
    description:
      "What “All page content should be contained by landmarks” means, why content outside header, nav, main and footer gets missed, and how to fix it.",
    h1: "All page content should be contained by landmarks",
    meaning: [
      "Landmarks are the big areas of a page that screen readers can list and jump between: the site header (`<header>`), menus (`<nav>`), the main content (`<main>`), sidebars (`<aside>`), the footer (`<footer>`), plus forms and sections that have a name. This message means some visible content sits outside all of them.",
      "Common culprits: a promotion bar above the header, a cookie notice, a “back to top” link, or a whole page built from `<div>`s with no landmarks at all.",
      "axe leaves out a few things on purpose: skip links that point somewhere valid, live regions (status messages), dialogs, SVG images, iframes (they’re checked inside), and content hidden from screen readers.",
    ],
    who: [
      "Screen-reader users often skim a page by jumping from landmark to landmark. Anything outside a landmark is skipped by that method, so they may never find the announcement, the phone number or the notice that sits there.",
      "This is a best practice, not a WCAG requirement. Landmarks are also one way to meet 2.4.1 Bypass Blocks and to show the page’s structure for 1.3.1.",
    ],
    find: [
      "Run the checker: each piece of content outside a landmark is outlined, so you can see which blocks are left out.",
      "In DevTools, look at the direct children of `<body>`: everything visible should be inside `<header>`, `<nav>`, `<main>`, `<aside>` or `<footer>`.",
    ],
    steps: [
      "Wrap the site’s top area (logo, menu) in `<header>`, the menu in `<nav>`, the page content in `<main>`, and the bottom area in `<footer>`.",
      "Move stray blocks into the landmark they belong to: a promo bar into the `<header>`, a “back to top” link into the `<footer>`.",
      "For a block that is its own thing (a cookie notice), make it a `<section>` with an `aria-label`, which turns it into a region landmark, or a `role=\"dialog\"` if it acts like one.",
      "Scan again until no content is left out.",
    ],
    examples: [
      {
        label: "A promo bar above the header",
        before: '<div class="promo">Free delivery this week</div>\n<header>…</header>',
        after: '<header>\n  <p class="promo">Free delivery this week</p>\n  …\n</header>',
      },
      {
        label: "A notice that stands alone",
        before: '<div class="notice">We use cookies…</div>',
        after: '<section class="notice" aria-label="Cookie notice">We use cookies…</section>',
      },
    ],
    pitfalls: [
      "A `<section>` without an accessible name is not a landmark, so it doesn’t fix this. Give it `aria-label` or `aria-labelledby`.",
      "Don’t wrap the whole page in one `<main>` including header and footer: that hides the page’s real structure. Each part should get its own landmark.",
    ],
    related: ["landmark-one-main", "bypass", "landmark-unique"],
  },

  "landmark-one-main": {
    title: "Document Does Not Have a Main Landmark: How to Fix",
    description:
      "What “Document does not have a main landmark” means, why screen-reader users need it to reach your content, and how to add a <main> element.",
    h1: "Document does not have a main landmark",
    lighthouse: "Document does not have a main landmark.",
    otherMessages: [{ tool: "axe-core wording", message: "Document should have one main landmark" }],
    meaning: [
      "The main landmark marks where the page’s own content is, separate from the header, menu and footer that repeat on every page. You create it with a `<main>` element (or `role=\"main\"` on another element). This message means the page has none that screen readers can reach.",
      "Pages built with older templates or page builders often use `<div id=\"content\">` for this, which looks the same but means nothing to assistive technology. A `<main>` hidden with `display: none` or `aria-hidden` doesn’t count. If a modal dialog is open when the page is checked, axe skips this rule.",
    ],
    who: [
      "Screen-reader users have a shortcut to jump straight to the main landmark, past the header and menu. Without one they have to find the start of the content by listening or searching.",
      "This is a best practice, not a WCAG requirement on its own. A `<main>` is also one of the ways to meet 2.4.1 Bypass Blocks.",
    ],
    find: [
      "Run the checker: this rule is reported once for the whole page.",
      "In Chrome DevTools, search the Elements panel for `<main` and `role=\"main\"`.",
    ],
    steps: [
      "Find the element that holds the page’s own content (often `<div id=\"content\">` or `<div class=\"page\">`).",
      "Change it to `<main>`, keeping its id and classes so the styles still apply.",
      "Make sure the header, menu and footer are outside it.",
      "Use only one visible `<main>` per page.",
    ],
    examples: [
      {
        label: "Content in a div",
        before: '<div class="header">…</div>\n<div id="content">…</div>\n<div class="footer">…</div>',
        after: '<header>…</header>\n<main id="content">…</main>\n<footer>…</footer>',
      },
    ],
    pitfalls: [
      "In single-page apps, put `<main>` in the app shell so it exists on every route, not only on some pages.",
      "Two visible `<main>` elements is a different problem, flagged by the duplicate-main rule.",
    ],
    related: ["landmark-no-duplicate-main", "landmark-main-is-top-level", "region", "bypass"],
  },

  "landmark-unique": {
    title: "Landmarks Should Have a Unique Role or Name: How to Fix",
    description:
      "What “Landmarks should have a unique role or role/label/title combination” means, and how to name two navs or regions with aria-label so they differ.",
    h1: "Landmarks should have a unique role or role/label/title (i.e. accessible name) combination",
    meaning: [
      "Screen readers show a list of the page’s landmarks: “banner”, “navigation”, “main”, “contentinfo”, and so on. This message means two or more landmarks have the same role and the same name (or both have no name), so they appear as identical entries in that list.",
      "The most common case is two `<nav>` elements without labels, one for the main menu and one in the footer, both announced as just “navigation”. It also happens with several `<aside>` sidebars, or `<section>`s with the same `aria-label`. axe compares names ignoring upper and lower case.",
    ],
    who: [
      "Screen-reader users choose a landmark from a list to jump to it. When two entries say the same thing, they have to try each one to find the one they want.",
      "This is a best practice, not a WCAG requirement.",
    ],
    find: [
      "Run the checker: the report outlines the first landmark and lists the others with the same role and name.",
      "In DevTools, search for `<nav`, `<aside` and `<section`, and check each one’s `aria-label` or `aria-labelledby`.",
    ],
    steps: [
      "For each repeated landmark, add an `aria-label` that says what it is: “Main”, “Footer”, “Breadcrumb”, “Related articles”.",
      "Or point `aria-labelledby` at the visible heading inside it.",
      "Don’t include the role word in the label (“Main navigation” is read as “Main navigation navigation”). “Main” is enough.",
      "If one of them isn’t really a landmark (a list of links that isn’t a menu), make it a `<div>` instead.",
    ],
    examples: [
      {
        label: "Two menus",
        before: "<nav>…main menu…</nav>\n<footer>\n  <nav>…footer links…</nav>\n</footer>",
        after: '<nav aria-label="Main">…main menu…</nav>\n<footer>\n  <nav aria-label="Footer">…footer links…</nav>\n</footer>',
      },
      {
        label: "Named by a visible heading",
        before: "<aside>\n  <h2>Related articles</h2>…\n</aside>\n<aside>\n  <h2>Newsletter</h2>…\n</aside>",
        after: '<aside aria-labelledby="rel">\n  <h2 id="rel">Related articles</h2>…\n</aside>\n<aside aria-labelledby="news">\n  <h2 id="news">Newsletter</h2>…\n</aside>',
      },
    ],
    related: ["region", "landmark-no-duplicate-main", "duplicate-id-aria"],
  },

  "landmark-no-duplicate-main": {
    title: "Document Should Not Have More Than One Main Landmark",
    description:
      "What “Document should not have more than one main landmark” means, why it confuses screen-reader users, and how to keep a single <main> per page.",
    h1: "Document should not have more than one main landmark",
    meaning: [
      "The page has two or more main landmarks that screen readers can reach: `<main>` elements, or elements with `role=\"main\"`. There should be one per page, around the page’s own content.",
      "It usually comes from templates nested inside each other (the layout has a `<main>` and the page template adds another), or a widget that brings its own. A `<main>` hidden with the `hidden` attribute, for example the inactive views of a single-page app, isn’t counted.",
    ],
    who: [
      "Screen readers’ “jump to main content” goes to the first main landmark. With two, users may land on the wrong one, or find two “main” entries in the landmarks list and not know which is the real one.",
      "This is a best practice, not a WCAG requirement. HTML itself also allows only one visible `<main>`.",
    ],
    find: [
      "Run the checker: the report outlines one main landmark and lists the others.",
      "In DevTools, search the Elements panel for `<main` and `role=\"main\"`.",
    ],
    steps: [
      "Keep the outer `<main>` that wraps the whole content area.",
      "Change the inner ones to `<div>`, `<section>` or `<article>`.",
      "If you have several views and only one shows at a time, hide the others with the `hidden` attribute.",
    ],
    examples: [
      {
        label: "Layout and page both add a main",
        before: '<main class="layout">\n  <main class="page">…</main>\n</main>',
        after: '<main class="layout">\n  <div class="page">…</div>\n</main>',
      },
    ],
    related: ["landmark-one-main", "landmark-main-is-top-level", "landmark-unique"],
  },

  "landmark-no-duplicate-banner": {
    title: "Document Should Not Have More Than One Banner Landmark",
    description:
      "What “Document should not have more than one banner landmark” means, when a <header> counts as the banner, and how to fix duplicate site headers.",
    h1: "Document should not have more than one banner landmark",
    meaning: [
      "The banner landmark is the site-wide header: logo, site name, often the main menu. A `<header>` element becomes the banner only when it isn’t inside an `<article>`, `<aside>`, `<main>`, `<nav>` or `<section>`; inside those it’s just the header of that part and isn’t a landmark. `role=\"banner\"` makes any element a banner.",
      "This message means the page has more than one banner that screen readers can reach: typically two top-level `<header>` elements (a top strip and the real header), or a `<header>` plus a `role=\"banner\"`.",
    ],
    who: [
      "Screen-reader users can jump to the banner to find the site name and menu. With two, the landmarks list shows two banners and they can’t tell which is the site header.",
      "This is a best practice, not a WCAG requirement.",
    ],
    find: [
      "Run the checker: the report outlines one banner and lists the others.",
      "In DevTools, search for `<header` and `role=\"banner\"`, and check which ones are not inside `<main>`, `<article>`, `<aside>`, `<nav>` or `<section>`.",
    ],
    steps: [
      "Keep one top-level `<header>` for the site header. Put a top strip (contact details, language switch) inside it.",
      "Page or article headers belong inside `<main>` or `<article>`; there they aren’t banners.",
      "Remove `role=\"banner\"` from anything that isn’t the site header.",
    ],
    examples: [
      {
        label: "A top strip and the header",
        before: '<header class="top-strip">Call us…</header>\n<header class="site-header">Logo, menu</header>',
        after: '<header class="site-header">\n  <div class="top-strip">Call us…</div>\n  Logo, menu\n</header>',
      },
    ],
    related: ["landmark-banner-is-top-level", "landmark-no-duplicate-contentinfo", "landmark-unique"],
  },

  "landmark-no-duplicate-contentinfo": {
    title: "Document Should Not Have More Than One Contentinfo Landmark",
    description:
      "What “Document should not have more than one contentinfo landmark” means, when a <footer> counts as contentinfo, and how to fix duplicate footers.",
    h1: "Document should not have more than one contentinfo landmark",
    meaning: [
      "“Contentinfo” is the screen-reader name for the site-wide footer: copyright, contact details, legal links. A `<footer>` becomes contentinfo only when it isn’t inside an `<article>`, `<aside>`, `<main>`, `<nav>` or `<section>`; inside those it’s just that part’s footer. `role=\"contentinfo\"` makes any element contentinfo.",
      "This message means the page has more than one: often a newsletter strip and the real footer both written as top-level `<footer>` elements.",
    ],
    who: [
      "Screen-reader users can jump to the footer to find contact details or legal links. With two contentinfo landmarks, they have to check both.",
      "This is a best practice, not a WCAG requirement.",
    ],
    find: [
      "Run the checker: the report outlines one and lists the others.",
      "In DevTools, search for `<footer` and `role=\"contentinfo\"`, and check which ones sit outside `<main>`, `<article>`, `<aside>`, `<nav>` and `<section>`.",
    ],
    steps: [
      "Keep one top-level `<footer>` and put all site-footer content in it.",
      "Footers of articles or cards belong inside the `<article>`, where they aren’t landmarks.",
      "Remove `role=\"contentinfo\"` from anything that isn’t the site footer.",
    ],
    examples: [
      {
        label: "Two top-level footers",
        before: '<footer class="newsletter">…</footer>\n<footer class="site-footer">© 2026 Acme</footer>',
        after: '<footer class="site-footer">\n  <div class="newsletter">…</div>\n  <p>© 2026 Acme</p>\n</footer>',
      },
    ],
    related: ["landmark-contentinfo-is-top-level", "landmark-no-duplicate-banner", "landmark-unique"],
  },

  "landmark-main-is-top-level": {
    title: "Main Landmark Should Not Be in Another Landmark: Fix",
    description:
      "What “Main landmark should not be contained in another landmark” means, and how to move <main> so it sits beside the header and footer, not inside them.",
    h1: "Main landmark should not be contained in another landmark",
    meaning: [
      "The `<main>` element (or `role=\"main\"`) is inside another landmark, such as a `<header>` that is the site banner, a `<nav>`, an `<aside>`, a `<footer>`, a named `<section>` or a `role=\"region\"`. The main landmark should be one of the page’s top-level areas, side by side with the header and footer.",
      "This often happens when a whole page is wrapped in a `<div role=\"region\">` or `<section aria-label>` by a framework or page builder.",
    ],
    who: [
      "Screen readers show landmarks as a tree. A main landmark nested inside, say, a navigation landmark is confusing: users jumping to “navigation” get the content, and the page outline doesn’t match what they see.",
      "This is a best practice, not a WCAG requirement.",
    ],
    find: [
      "Run the checker: it outlines the `<main>` that’s nested.",
      "In DevTools, select the `<main>` and look at its ancestors in the breadcrumb at the bottom of the Elements panel for `header`, `nav`, `aside`, `footer`, a named `section` or a `role` attribute.",
    ],
    steps: [
      "Move `<main>` out so its parent is `<body>` (or a plain `<div>` wrapper).",
      "If a wrapper around the whole page has a landmark role or a name that makes it a region, remove that role or name.",
    ],
    examples: [
      {
        label: "Main inside a named section",
        before: '<section aria-label="Page">\n  <header>…</header>\n  <main>…</main>\n</section>',
        after: '<div class="page">\n  <header>…</header>\n  <main>…</main>\n</div>',
      },
    ],
    related: ["landmark-one-main", "landmark-no-duplicate-main", "region"],
  },

  "landmark-banner-is-top-level": {
    title: "Banner Landmark Should Not Be in Another Landmark: Fix",
    description:
      "What “Banner landmark should not be contained in another landmark” means, and how to place the site header at the top level of the page.",
    h1: "Banner landmark should not be contained in another landmark",
    meaning: [
      "The banner is the site-wide header. This message means it sits inside another landmark, so it’s no longer one of the page’s top-level areas.",
      "A plain `<header>` inside `<article>`, `<aside>`, `<main>`, `<nav>` or `<section>` isn’t a banner at all, so this rule ignores it. It catches the cases that are still banners: an element with `role=\"banner\"` placed inside a landmark, or a top-level `<header>` inside something given a landmark role, such as `<div role=\"main\">` or `<div role=\"region\" aria-label=\"…\">`.",
    ],
    who: [
      "Screen-reader users expect the banner beside main and contentinfo, not inside one of them. A nested banner makes the landmark list confusing and the site header harder to find.",
      "This is a best practice, not a WCAG requirement.",
    ],
    find: [
      "Run the checker: it outlines the nested banner.",
      "In DevTools, select it and check its ancestors for a `role` attribute or a landmark element.",
    ],
    steps: [
      "Move the site header out so it’s a direct child of `<body>` (or of a plain `<div>` wrapper).",
      "If the nested element isn’t the site header (it’s a page or section header), remove its `role=\"banner\"`.",
      "Remove landmark roles from wrappers around the whole page.",
    ],
    examples: [
      {
        label: "Explicit banner inside main",
        before: '<main>\n  <div role="banner">Article intro</div>\n</main>',
        after: '<main>\n  <header>Article intro</header>\n</main>',
      },
    ],
    related: ["landmark-no-duplicate-banner", "landmark-main-is-top-level", "region"],
  },

  "landmark-contentinfo-is-top-level": {
    title: "Contentinfo Landmark Should Not Be in Another Landmark",
    description:
      "What “Contentinfo landmark should not be contained in another landmark” means, and how to place the site footer at the top level of the page.",
    h1: "Contentinfo landmark should not be contained in another landmark",
    meaning: [
      "Contentinfo is the site-wide footer. This message means it sits inside another landmark, often because the footer was placed inside `<main>` with `role=\"contentinfo\"`, or the whole page is wrapped in an element with a landmark role.",
      "A plain `<footer>` inside `<article>`, `<aside>`, `<main>`, `<nav>` or `<section>` isn’t contentinfo, so this rule ignores it. It flags elements with `role=\"contentinfo\"` inside a landmark, and top-level `<footer>`s inside something given a landmark role.",
    ],
    who: [
      "Screen-reader users expect the site footer as its own top-level landmark. Nested inside main, it’s announced as part of the content and is harder to find.",
      "This is a best practice, not a WCAG requirement.",
    ],
    find: [
      "Run the checker: it outlines the nested footer.",
      "In DevTools, select it and check its ancestors for `<main>`, `<aside>`, `<nav>` or a `role` attribute.",
    ],
    steps: [
      "Move the site footer out so it’s a direct child of `<body>` (or a plain `<div>` wrapper), after `<main>`.",
      "If the element isn’t the site footer, remove its `role=\"contentinfo\"`; a plain `<footer>` inside the content is fine.",
    ],
    examples: [
      {
        label: "Site footer inside main",
        before: '<main>\n  …\n  <div role="contentinfo">© 2026 Acme</div>\n</main>',
        after: "<main>…</main>\n<footer>© 2026 Acme</footer>",
      },
    ],
    related: ["landmark-no-duplicate-contentinfo", "landmark-main-is-top-level", "region"],
  },

  "html-has-lang": {
    title: "<html> Element Does Not Have a [lang] Attribute: Fix",
    description:
      "What “<html> element does not have a [lang] attribute” means, why screen readers need the page language, and the one-line fix with the right code.",
    h1: "`<html>` element does not have a `[lang]` attribute",
    lighthouse: "`<html>` element does not have a `[lang]` attribute",
    otherMessages: [{ tool: "axe-core wording", message: "`<html>` element must have a lang attribute" }],
    meaning: [
      "The `lang` attribute on the `<html>` element tells browsers and assistive technology what language the page is written in, such as `lang=\"en\"` for English. This message means it is missing or empty.",
      "An `xml:lang` attribute on its own isn’t enough for ordinary HTML pages; it only counts in XHTML. Some site builders and older templates leave `lang` out, and some JavaScript apps render an `<html>` tag without it.",
    ],
    who: [
      "Screen readers choose a voice and pronunciation rules from the page language. Without it they use the user’s default, so an English page might be read with French pronunciation, or a Hungarian page with English rules, which can make it unintelligible.",
      "Braille displays, browser translation, spell checkers and hyphenation also use the page language. This is a Level A requirement (3.1.1 Language of Page).",
    ],
    find: [
      "Run the checker: this rule is reported once for the page.",
      "Right-click the page, choose View Page Source, and look at the `<html>` tag near the top.",
      "In a framework, find where the `<html>` tag is written: the root layout in Next.js, `index.html` in Vite or Create React App, `header.php` in WordPress themes.",
    ],
    steps: [
      "Add `lang` with the code for the page’s main language: `en`, `de`, `fr`, `es`, `hu`…",
      "Add a region only if it matters, for example `en-GB` or `pt-BR`.",
      "On a multilingual site, set it per page to that page’s language, not always to the default.",
      "Mark passages in another language with `lang` on their own element (see the valid-lang rule).",
    ],
    examples: [
      {
        label: "Plain HTML",
        before: "<!doctype html>\n<html>",
        after: '<!doctype html>\n<html lang="en">',
      },
      {
        label: "Next.js root layout",
        before: "<html>\n  <body>{children}</body>\n</html>",
        after: '<html lang="en">\n  <body>{children}</body>\n</html>',
      },
    ],
    pitfalls: [
      "The value must be a language code, not a name: `lang=\"english\"` fails the separate html-lang-valid rule.",
      "Setting `lang` with JavaScript after the page loads works for the check, but screen readers may already have started reading. Put it in the HTML the server sends.",
    ],
    related: ["html-lang-valid", "valid-lang", "document-title"],
  },

  "html-lang-valid": {
    title: "<html> Element Does Not Have a Valid [lang] Value: Fix",
    description:
      "What “<html> element does not have a valid value for its [lang] attribute” means, and how to use a real language code like en, en-GB or de.",
    h1: "`<html>` element does not have a valid value for its `[lang]` attribute",
    lighthouse: "`<html>` element does not have a valid value for its `[lang]` attribute.",
    otherMessages: [{ tool: "axe-core wording", message: "`<html>` element must have a valid value for the lang attribute" }],
    meaning: [
      "The page’s `<html>` element has a `lang` (or `xml:lang`) attribute, but its value isn’t a language code that assistive technology recognises. Language codes follow a standard called BCP 47: a short language code, optionally followed by a region, such as `en`, `en-US`, `fr-CA` or `zh-Hant`.",
      "axe checks the first part, before any hyphen, against the list of real language codes. Typical mistakes: a language name (`english`), a country code instead of a language (`uk` is Ukrainian, `gr` isn’t a language), an underscore (`en_US`), or a CMS placeholder that was never filled in.",
    ],
    who: [
      "Screen readers ignore a language they don’t recognise and fall back to the user’s default voice, so the page can be read with the wrong pronunciation. It’s as if the attribute were missing.",
      "This fails WCAG 3.1.1 Language of Page (Level A).",
    ],
    find: [
      "Run the checker: the report shows the value it found.",
      "View the page source and read the `<html lang=\"…\">` value.",
    ],
    steps: [
      "Look up the right code for the language: English `en`, German `de`, Greek `el`, Czech `cs`, Ukrainian `uk`, Japanese `ja`, Chinese `zh`.",
      "Use a hyphen, not an underscore, before a region: `en-GB`, `pt-BR`.",
      "Fix it where the `<html>` tag is generated (theme, layout, CMS language setting), not on one page.",
    ],
    examples: [
      {
        label: "Language name",
        before: '<html lang="english">',
        after: '<html lang="en">',
      },
      {
        label: "Underscore and country code",
        before: '<html lang="gr_GR">',
        after: '<html lang="el-GR">',
      },
    ],
    pitfalls: [
      "axe only validates the language part. `en-XX` passes the check even though `XX` isn’t a real region, so double-check the region yourself.",
      "A code that is real but wrong (`de` on an English page) passes the check and still makes screen readers use the wrong voice. A person has to confirm it matches the content.",
    ],
    related: ["html-has-lang", "valid-lang"],
  },

  "valid-lang": {
    title: "[lang] Attributes Do Not Have a Valid Value: How to Fix",
    description:
      "What “[lang] attributes do not have a valid value” means, why foreign-language passages need a real language code, and how to fix it.",
    h1: "`[lang]` attributes do not have a valid value",
    lighthouse: "`[lang]` attributes do not have a valid value",
    otherMessages: [{ tool: "axe-core wording", message: "lang attribute must have a valid value" }],
    meaning: [
      "Besides the page language on `<html>`, any element can carry a `lang` attribute to say that its text is in a different language, such as a French quote in an English article, or the language names in a language switcher. This message means one of those attributes, on an element other than `<html>`, has a value that isn’t a real language code.",
      "axe only flags elements that actually contain text. The same mistakes as on `<html>` apply: names instead of codes (`lang=\"german\"`), underscores (`de_DE`), country codes used as languages, or template placeholders.",
    ],
    who: [
      "Screen readers switch voice when the language changes, so a German phrase is read with German pronunciation. With an invalid code they can’t switch, and read the passage with the page’s voice, which can make it hard to understand.",
      "This fails WCAG 3.1.2 Language of Parts (Level AA).",
    ],
    find: [
      "Run the checker: each element with a bad value is outlined, and the value is shown.",
      "In DevTools, search the Elements panel for `lang=` and check each value.",
      "Language switchers are the usual place: each language name often carries its own `lang`.",
    ],
    steps: [
      "Replace the value with the correct BCP 47 code: `fr`, `de`, `es`, `pt-BR`, `zh-Hans`…",
      "If the element isn’t in another language, remove the attribute.",
      "Fix the template or component that writes the attribute, so every instance is corrected.",
    ],
    examples: [
      {
        label: "Language switcher",
        before: '<a href="/de/" lang="german">Deutsch</a>',
        after: '<a href="/de/" lang="de">Deutsch</a>',
      },
      {
        label: "A quotation",
        before: '<blockquote lang="fr_FR">Liberté, égalité, fraternité</blockquote>',
        after: '<blockquote lang="fr">Liberté, égalité, fraternité</blockquote>',
      },
    ],
    pitfalls: [
      "Proper names, technical terms and words that have become part of the surrounding language (“café” in English) don’t need their own `lang`.",
      "Passing this check doesn’t mean every foreign passage is marked. Missing `lang` on a passage isn’t something a tool can detect; a person has to look.",
    ],
    related: ["html-has-lang", "html-lang-valid"],
  },

  "document-title": {
    title: "Document Doesn't Have a <title> Element: How to Fix",
    description:
      "What “Document doesn't have a <title> element” means, why screen readers and tabs need it, and how to write a short, unique page title.",
    h1: "Document doesn’t have a `<title>` element",
    lighthouse: "Document doesn't have a `<title>` element",
    otherMessages: [{ tool: "axe-core wording", message: "Documents must have `<title>` element to aid in navigation" }],
    meaning: [
      "The `<title>` element in the page’s `<head>` is the page’s name: it shows in the browser tab, in bookmarks and history, and as the headline in search results. This message means the page has no title, or the title is empty or only spaces.",
      "It’s common on pages built by JavaScript that set the title late or not at all, error and redirect pages, and documents produced by site builders where the title field was left blank.",
    ],
    who: [
      "The title is the first thing a screen reader announces when a page opens or when switching tabs. Without it, blind users hear the address or “untitled” and can’t tell which page or tab they’re on.",
      "People with memory or attention difficulties, and anyone with many tabs open, also rely on titles to find their place. This fails WCAG 2.4.2 Page Titled (Level A).",
    ],
    find: [
      "Run the checker: this rule is reported once for the page.",
      "Look at the browser tab: if it shows the address or nothing, the title is missing.",
      "View the page source and search for `<title>`; in DevTools, look inside `<head>`.",
    ],
    steps: [
      "Add `<title>` inside `<head>`.",
      "Describe this page first, then the site: “Pricing | Acme” rather than “Acme | Pricing”, so the unique part is heard first.",
      "Make each page’s title different, so tabs and search results can be told apart.",
      "In a framework, set it in the page metadata (Next.js `metadata.title`, a `<Helmet>` or the router’s title setting) so it’s in the HTML the server sends.",
      "In single-page apps, update the title on every route change.",
    ],
    examples: [
      {
        label: "Missing title",
        before: '<head>\n  <meta charset="utf-8">\n</head>',
        after: '<head>\n  <meta charset="utf-8">\n  <title>Pricing | Acme</title>\n</head>',
      },
      {
        label: "Next.js page",
        before: "export default function Pricing() { … }",
        after: 'export const metadata = { title: "Pricing | Acme" };\nexport default function Pricing() { … }',
      },
    ],
    pitfalls: [
      "A title that exists but says nothing useful (“Home”, “Untitled”, the same text on every page) passes the check but doesn’t meet 2.4.2. A person has to judge whether it describes the page.",
      "A `<title>` inside the `<body>` or inside an SVG isn’t the document’s title.",
    ],
    related: ["html-has-lang", "page-has-heading-one", "frame-title"],
  },
};
