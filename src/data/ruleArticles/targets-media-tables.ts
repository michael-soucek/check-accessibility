// Fix guide articles: touch targets, zoom, timing, keyboard, frames, video, lists and tables.
import type { RuleArticle } from "./types";

export const ARTICLES_TARGETS_MEDIA_TABLES: Record<string, RuleArticle> = {
  "target-size": {
    title: "Tap Targets Not Sized Appropriately? Fix Touch Target Size",
    description:
      "What “Touch targets do not have sufficient size or spacing” means, the 24 px rule in WCAG 2.2, and how to fix small buttons and links with CSS.",
    h1: "Touch targets do not have sufficient size or spacing",
    lighthouse: "Touch targets do not have sufficient size or spacing.",
    otherMessages: [
      { tool: "Older Lighthouse (version 11 and earlier, SEO section)", message: "Tap targets are not sized appropriately" },
    ],
    meaning: [
      "A target is anything you click or tap: a link, a button, a checkbox, an icon. This message means at least one of them is smaller than 24 by 24 CSS pixels and sits so close to another target that a finger or an unsteady mouse could easily hit the wrong one.",
      "The rule comes from WCAG 2.2 success criterion 2.5.8 Target Size (Minimum), Level AA. A target passes if it is at least 24×24 pixels. A smaller target also passes if it has enough space around it: imagine a circle 24 pixels across centred on the target. If that circle doesn’t overlap another target, or another target’s circle, the spacing is enough.",
      "If you remember the older Lighthouse message “Tap targets are not sized appropriately”, that was a different, stricter test in Lighthouse’s SEO section, based on 48×48 pixels. Lighthouse 12 removed it, and the accessibility section now runs this axe-core rule, which uses WCAG’s 24 pixels. 48 pixels is still a good size to aim for on touch screens; 24 is the minimum the standard asks for.",
      "WCAG makes some exceptions: links inside a sentence or paragraph, a small control when another control on the same page does the same thing at a proper size, controls whose size the browser sets and you haven’t styled, and cases where the small size is essential (for example, pins on a map). axe-core skips links inside running text by itself; the other exceptions need a person to judge.",
    ],
    who: [
      "People with tremors, arthritis, cerebral palsy or limited hand control, people using a head pointer or a stylus, older people, and anyone using a phone on a bus or with one thumb. Tapping the wrong link or the wrong pagination number is frustrating for everyone, and for some people it makes a site unusable.",
    ],
    find: [
      "Run the checker on the page: each failing target is outlined on a screenshot, and the details give its size and how close the nearest neighbour is.",
      "In Chrome DevTools, hover the element in the Elements panel to see its width and height, or check the Computed tab. Look at the size of the clickable element itself, not the icon inside it.",
      "Usual suspects: icon links in a footer or social bar, close “×” buttons, pagination numbers, carousel dots, small checkboxes and radio buttons, and tag or filter “chips” packed tightly together.",
    ],
    steps: [
      "Make the clickable element itself bigger: give it `min-width` and `min-height` of at least 24px. Padding counts, so a 16px icon with 4px of padding all round is 24px.",
      "For links and buttons that wrap an icon, put the size on the `<a>` or `<button>`, not on the `<svg>` inside. Use `display: inline-flex` (or `inline-block`) so the size applies.",
      "If you can’t make it bigger, add space between targets with `gap` or `margin` so each one has 24 pixels of room measured from its centre.",
      "For checkboxes and radio buttons, a `<label>` wrapped around or linked to the input makes the label text clickable too, which is the easiest way to get a large target.",
      "On touch-first designs, aim for 44 to 48 pixels. It costs little and helps far more people than the minimum.",
      "Scan again to confirm the rule no longer appears.",
    ],
    examples: [
      {
        label: "Small icon links in a row",
        before: ".social a { width: 16px; height: 16px; }\n.social { display: flex; gap: 2px; }",
        after: ".social a {\n  display: inline-flex; align-items: center; justify-content: center;\n  min-width: 24px; min-height: 24px; padding: 4px;\n}\n.social { display: flex; gap: 8px; }",
      },
      {
        label: "Pagination numbers",
        before: '<a href="?page=2" class="page">2</a><a href="?page=3" class="page">3</a>\n.page { font-size: 12px; padding: 0 2px; }',
        after: '<a href="?page=2" class="page">2</a><a href="?page=3" class="page">3</a>\n.page { display: inline-block; min-width: 32px;\n  min-height: 32px; padding: 6px; text-align: center; }',
      },
    ],
    pitfalls: [
      "Making the icon bigger but not the link or button around it. The clickable box is what’s measured.",
      "A negative margin or an overlapping element can cover part of a target. axe-core treats a target that another element fully covers as not clickable, and a partly covered one as smaller.",
      "Links inside a sentence are exempt, so you don’t need to space out every link in your text. A row of links in a footer or nav is not running text and is checked.",
      "Some results say “needs review” rather than “fail”: for example, when the element isn’t in the keyboard tab order, or content overflows it. Look at those by hand.",
    ],
    related: ["meta-viewport", "link-name", "button-name"],
  },

  "meta-viewport": {
    title: "Zooming and Scaling Must Not Be Disabled: How to Fix",
    description:
      "Why blocking pinch-zoom with user-scalable=no or maximum-scale fails WCAG 1.4.4, who it affects, and the one-line viewport tag that fixes it.",
    h1: "Zooming and scaling must not be disabled",
    lighthouse:
      "`[user-scalable=\"no\"]` is used in the `<meta name=\"viewport\">` element or the `[maximum-scale]` attribute is less than 5.",
    meaning: [
      "The `<meta name=\"viewport\">` tag in the page’s `<head>` tells phones and tablets how to size the page. It can also stop people from zooming in with two fingers. This message means the tag does that, so on a phone the text can’t be made larger.",
      "axe-core’s WCAG rule (`meta-viewport`) fails the page when the tag contains `user-scalable=no` (or `user-scalable=0`), or a `maximum-scale` below 2, because the text then can’t be enlarged to 200%, which success criterion 1.4.4 Resize Text asks for. A separate best-practice rule (`meta-viewport-large`) also flags a `maximum-scale` from 2 up to just under 5. Lighthouse’s wording mentions 5 for that reason. The simplest fix is to leave `maximum-scale` out entirely, which passes both.",
      "Some browsers, such as Safari on iPhone, now ignore these settings and let people zoom anyway, but others still obey them, so the tag is still a real barrier.",
    ],
    who: [
      "People with low vision rely on pinch-zoom to read small text on a phone. Older people, people with dyslexia and anyone who left their glasses at home use it too. Blocking zoom means they either can’t use the site on mobile or have to switch to a desktop computer.",
    ],
    find: [
      "View the page source (Ctrl+U or Cmd+Option+U) and search for `viewport`. There should be one tag; read its `content` value.",
      "Look for `user-scalable=no`, `user-scalable=0`, and `maximum-scale=1` (or any value under 5).",
      "If you use a site builder or theme, the tag is usually in the theme’s header template or a “mobile settings” option.",
    ],
    steps: [
      "Remove `user-scalable=no` (or `=0`) from the viewport tag.",
      "Remove `maximum-scale` too, or set it to at least 5. Leaving it out is simplest and lets people zoom as far as their browser allows.",
      "Keep `width=device-width, initial-scale=1`: that part is fine and needed for a mobile layout.",
      "If zoom was blocked to stop form fields zooming in on iPhone, set the input font size to at least 16px instead. iOS only auto-zooms into fields with smaller text.",
      "If zoom was blocked because the layout breaks when zoomed, fix the layout: that breakage is itself an accessibility problem.",
    ],
    examples: [
      {
        label: "Viewport tag",
        before: '<meta name="viewport"\n  content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">',
        after: '<meta name="viewport" content="width=device-width, initial-scale=1">',
      },
    ],
    pitfalls: [
      "Changing `maximum-scale=1` to `maximum-scale=2`. That passes the WCAG rule but still fails the best-practice rule and Lighthouse. Remove it or use 5 or more.",
      "A second viewport tag added by a plugin or script can bring the problem back. Check the page as it loads in the browser, not only your template.",
      "Disabling zoom with JavaScript (cancelling touch events or the `gesturestart` event) isn’t caught by this rule but blocks people just the same.",
    ],
    related: ["target-size"],
  },

  "meta-refresh": {
    title: "The Document Uses <meta http-equiv=\"refresh\">: How to Fix",
    description:
      "What the meta refresh accessibility error means, why timed reloads and redirects fail WCAG 2.2.1, and how to replace them with server redirects.",
    h1: "The document uses `<meta http-equiv=\"refresh\">`",
    lighthouse: "The document uses `<meta http-equiv=\"refresh\">`",
    meaning: [
      "A `<meta http-equiv=\"refresh\">` tag makes the browser reload the page, or jump to another address, after a number of seconds. This message means the page has one with a delay, so the page changes on a timer that the visitor didn’t ask for and can’t stop.",
      "axe-core fails any refresh or redirect with a delay of more than 0 seconds and up to 20 hours (72,000 seconds). An instant redirect (`content=\"0; url=…\"`) passes, because nothing changes while someone is reading. Delays over 20 hours pass because WCAG success criterion 2.2.1 Timing Adjustable makes an exception for time limits longer than that.",
    ],
    who: [
      "Screen-reader users lose their place when the page reloads and are taken back to the top. People who read slowly, people with cognitive disabilities and people who use magnification may not finish reading, or filling in a form, before the page moves on. A sudden redirect can also be confusing for anyone, because the page they were on vanishes.",
    ],
    find: [
      "View the page source and search for `http-equiv=\"refresh\"`. The `content` attribute starts with the delay in seconds, sometimes followed by `url=` and the address it goes to.",
      "Common places: “this page has moved, you will be redirected in 5 seconds” pages, live score or news pages that reload every minute, and old site templates.",
    ],
    steps: [
      "For a page that has moved, use a server-side redirect (HTTP 301 or 308) instead. Your web server, hosting panel or framework has a redirects setting. It is also better for search engines.",
      "If you can’t set server redirects, use a refresh with a delay of `0`, or a normal link that says where the page has moved, and let the visitor click it.",
      "For content that updates, load new data with JavaScript into part of the page instead of reloading the whole page, and give people a way to pause updates.",
      "If a timed reload really is needed, let the visitor turn it off or extend it before it happens.",
    ],
    examples: [
      {
        label: "Moved page",
        before: '<meta http-equiv="refresh" content="5; url=https://example.com/new-page">',
        after: '<!-- Server redirect, e.g. in nginx: -->\nlocation = /old-page { return 301 /new-page; }\n\n<!-- Or, if you can only edit HTML: -->\n<p>This page has moved to <a href="/new-page">our new page</a>.</p>',
      },
      {
        label: "Page that reloads every minute",
        before: '<meta http-equiv="refresh" content="60">',
        after: "<!-- Remove the tag; update just the scores with JavaScript,\n     and offer a Pause updates button. -->",
      },
    ],
    pitfalls: [
      "A JavaScript timer (`setTimeout(() => location.reload(), 30000)`) causes the same problem, but this rule only sees the meta tag.",
      "`content=\"0\"` with no url reloads instantly and passes this rule, but a page that reloads itself in a loop is still a problem.",
    ],
    related: ["document-title"],
  },

  "scrollable-region-focusable": {
    title: "Scrollable Region Must Have Keyboard Access: How to Fix",
    description:
      "Fix the “Scrollable region must have keyboard access” error: why keyboard users can’t scroll some boxes, and how tabindex=\"0\" and a name fix it.",
    h1: "Scrollable region must have keyboard access",
    meaning: [
      "Some boxes on a page scroll on their own: a wide table in a scroll container, a code sample, a terms-and-conditions box, a chat log. With a mouse or a touch screen you scroll them directly. With a keyboard you can only scroll a box if focus is inside it, by pressing the arrow keys.",
      "This message means a box scrolls, has content hidden out of view, and contains nothing that can receive keyboard focus, and the box itself can’t be focused either. A keyboard user can’t reach it, so they can’t scroll it and can’t read what’s hidden.",
      "Lighthouse has no audit with this wording; the message comes from axe-core and the tools built on it.",
    ],
    who: [
      "People who use only a keyboard: many blind people, people with motor disabilities who can’t use a mouse, and people using switch devices or other keyboard-like input. Success criteria 2.1.1 Keyboard and 2.1.3 Keyboard (No Exception) require everything to work from a keyboard.",
    ],
    find: [
      "Run the checker; the report outlines each scrollable box that fails.",
      "Press Tab through the page. When you pass a box with a scrollbar and focus never lands in it, try the arrow keys: if the box doesn’t scroll, that’s the one.",
      "In CSS, look for containers with `overflow: auto`, `overflow: scroll`, `overflow-x` or `overflow-y` set.",
    ],
    steps: [
      "Add `tabindex=\"0\"` to the scrolling container so it joins the Tab order.",
      "Give it a name, so a screen reader can say what it is when focus lands there: add `role=\"region\"` and an `aria-label` (or `aria-labelledby` pointing at a visible heading).",
      "Make sure the container shows a visible focus outline when focused.",
      "Alternatively, if the box contains links or buttons, keyboard users can tab to them and the box scrolls along; that also passes. But a box with only text needs the container to be focusable.",
      "Better still, ask whether the box needs to scroll at all. Letting the content take its natural height is often simpler for everyone.",
    ],
    examples: [
      {
        label: "Wide table in a scroll container",
        before: '<div class="table-scroll" style="overflow-x: auto">\n  <table>…</table>\n</div>',
        after: '<div class="table-scroll" style="overflow-x: auto"\n     tabindex="0" role="region" aria-label="Price comparison table">\n  <table>…</table>\n</div>',
      },
    ],
    pitfalls: [
      "Adding `tabindex=\"0\"` without a name: screen readers then announce an unnamed group. Add the role and label too.",
      "Removing the focus outline with `outline: none` on the container. Keyboard users need to see where they are.",
      "Recent versions of Chrome let keyboard users focus some scrollable areas on their own, but other browsers don’t, so don’t rely on it.",
    ],
    related: ["tabindex", "region", "nested-interactive"],
  },

  tabindex: {
    title: "Some Elements Have a [tabindex] Value Greater Than 0: Fix",
    description:
      "Why a tabindex greater than 0 breaks the keyboard order of a page, who it affects, and how to fix it with tabindex=\"0\" and source order.",
    h1: "Some elements have a `[tabindex]` value greater than 0",
    lighthouse: "Some elements have a `[tabindex]` value greater than 0",
    meaning: [
      "When someone presses Tab, the browser moves through links, buttons and fields in the order they appear in the code. A `tabindex` of 1 or more changes that: every element with a positive tabindex is visited first, from the lowest number up, and only then the rest of the page in normal order.",
      "This message means at least one element has `tabindex=\"1\"` or higher. It’s a best practice from axe-core, not a WCAG failure on its own, but it very often causes one: the keyboard order no longer matches what people see, which is what success criterion 2.4.3 Focus Order is about.",
    ],
    who: [
      "Keyboard users and screen-reader users. Focus jumps around the page in an order that doesn’t match the layout, skips back to the top, or lands on something far from where they were reading. Sighted keyboard users lose track of where focus is; screen-reader users hear the page in a confusing order.",
    ],
    find: [
      "Run the checker; it lists each element with a positive tabindex.",
      "In the browser console, run `document.querySelectorAll('[tabindex]')` and look for values above 0.",
      "Search your templates for `tabindex=` and `tabIndex={` with a number other than 0 or -1.",
    ],
    steps: [
      "Change positive values to `tabindex=\"0\"` if the element needs to be focusable (for example a custom control), or remove the attribute if the element is already focusable (links, buttons, inputs).",
      "If the order is wrong without it, fix the order of the HTML so it matches the visual order, rather than forcing it with numbers.",
      "Use `tabindex=\"-1\"` only for elements you move focus to with JavaScript (for example a dialog or an error summary) but that shouldn’t be in the Tab order.",
      "Tab through the page afterwards: focus should move from top to bottom, left to right (for left-to-right languages), following what you see.",
    ],
    examples: [
      {
        label: "Search box forced to come first",
        before: '<input type="search" aria-label="Search" tabindex="1">\n<button tabindex="2">Go</button>',
        after: '<input type="search" aria-label="Search">\n<button>Go</button>',
      },
    ],
    pitfalls: [
      "Putting `tabindex=\"1\"` on a search box so it’s reached first. Visitors then can’t get back to it in a natural order. A skip link is a better way to give fast access.",
      "CSS that reorders the layout (`order`, `flex-direction: row-reverse`, grid placement) also makes the keyboard order differ from the visual order. Fix the source order instead.",
    ],
    related: ["skip-link", "accesskeys", "scrollable-region-focusable"],
  },

  accesskeys: {
    title: "[accesskey] Values Are Not Unique: How to Fix",
    description:
      "What the “[accesskey] values are not unique” message means, why duplicate keyboard shortcuts are a problem, and how to fix or remove them.",
    h1: "`[accesskey]` values are not unique",
    lighthouse: "`[accesskey]` values are not unique",
    meaning: [
      "The `accesskey` attribute gives an element a keyboard shortcut, such as Alt+S to jump to the search box. This message means two or more elements on the page use the same key (axe-core compares them ignoring upper and lower case), so the shortcut is ambiguous: browsers handle it differently, and some only reach the first one.",
      "It’s a best practice from axe-core, not a WCAG requirement on its own.",
    ],
    who: [
      "Keyboard users who know and use the shortcut. With a duplicate, the key takes them to the wrong place or does nothing they expect. Access keys can also clash with shortcuts in the browser or in screen readers, which is a reason many sites avoid them.",
    ],
    find: [
      "Run the checker; it lists the duplicate key and every element that uses it.",
      "In the browser console, run `[...document.querySelectorAll('[accesskey]')].map(e => e.accessKey)` to see all keys used.",
    ],
    steps: [
      "Give each element its own key, or remove the duplicates.",
      "Ask whether you need access keys at all. They’re hard to discover, the modifier keys differ between browsers and systems, and they can override shortcuts people rely on. Removing them is often the cleanest fix.",
      "If you keep them, tell people what they are on the page (for example on an accessibility page).",
    ],
    examples: [
      {
        label: "Two links sharing a key",
        before: '<a href="/" accesskey="h">Home</a>\n<a href="/help" accesskey="h">Help</a>',
        after: '<a href="/">Home</a>\n<a href="/help">Help</a>',
      },
    ],
    pitfalls: ["Hidden elements are ignored, so a duplicate on a hidden menu only shows up when the menu is visible during the scan."],
    related: ["tabindex", "skip-link"],
  },

  "frame-title": {
    title: "Frames Must Have an Accessible Name: Fix iframe Titles",
    description:
      "Fix “Frames must have an accessible name” and “<iframe> elements do not have a title”: who it affects and how to add a title to every iframe.",
    h1: "Frames must have an accessible name",
    lighthouse: "`<frame>` or `<iframe>` elements do not have a title",
    meaning: [
      "An `<iframe>` puts another page inside yours: a YouTube or Vimeo video, a Google map, a booking widget, a payment form, a chat window. Screen readers announce each frame, and they use its name to say what it is. This message means a frame has no name, so it is announced as just “frame”, or by its address.",
      "The name usually comes from the `title` attribute. `aria-label` and `aria-labelledby` also count. Frames that are removed from the keyboard order with `tabindex=\"-1\"` and frames marked as decoration aren’t checked.",
    ],
    who: [
      "Screen-reader users, who move between frames and need to know which is the video, which is the map and which is the form before they go in. Without a name they have to enter each frame to find out.",
    ],
    find: [
      "Run the checker; each nameless frame is listed with its address.",
      "View the page source and search for `<iframe`. Check that each one has a `title`.",
      "Embed codes copied from video, map and form services often have no title, or a generic one.",
    ],
    steps: [
      "Add a `title` to every `<iframe>` that says what is inside, in a few words: “Video: how to set up your account”, “Map of our office”, “Booking form”.",
      "If a plugin or embed script creates the frame, look for a title or accessibility option in its settings, or set the attribute with JavaScript after it loads.",
      "If a frame only holds an invisible tracking script, hide it properly (`hidden` or `display: none`) or mark it `aria-hidden=\"true\"` with `tabindex=\"-1\"`.",
      "Give each frame a different title if there are several (see the related rule on unique frame titles).",
    ],
    examples: [
      {
        label: "YouTube embed",
        before: '<iframe src="https://www.youtube.com/embed/abc123" allowfullscreen></iframe>',
        after: '<iframe src="https://www.youtube.com/embed/abc123" allowfullscreen\n  title="Video: setting up your first project"></iframe>',
      },
    ],
    pitfalls: [
      "A title like “iframe” or “embed” passes the automated test but tells people nothing. Describe the content.",
      "The page inside the frame should also have its own `<title>` and `lang`, but that page is checked separately.",
    ],
    related: ["frame-title-unique", "document-title", "video-caption"],
  },

  "frame-title-unique": {
    title: "Frames Must Have a Unique Title Attribute: How to Fix",
    description:
      "Why two iframes with the same title confuse screen-reader users, and how to give every frame on the page its own descriptive title.",
    h1: "Frames must have a unique title attribute",
    meaning: [
      "Every frame (`<iframe>` or `<frame>`) needs a title that says what it contains. This message means two or more frames on the page share the same title, so they sound identical in a screen reader’s list of frames. axe-core compares titles ignoring capitals and extra spaces, so “Video” and “ video ” count as the same.",
      "Lighthouse has no audit with this wording; the message comes from axe-core and the tools built on it.",
    ],
    who: [
      "Screen-reader users choosing which frame to go into. If three videos are all called “YouTube video player”, they can’t tell which is which without entering each one.",
    ],
    find: [
      "Run the checker; it lists frames with the same title.",
      "View the page source and compare the `title` of each `<iframe>`. Embed codes from the same service often carry the same default title.",
    ],
    steps: [
      "Change each title so it names the specific content: “Video: product tour”, “Video: customer story from Anna’s bakery”.",
      "If the frames really show the same thing, ask whether you need both. If you do, say how they differ (“Map of the north entrance”, “Map of the south entrance”).",
    ],
    examples: [
      {
        label: "Two videos",
        before: '<iframe src="…/embed/a1" title="YouTube video player"></iframe>\n<iframe src="…/embed/b2" title="YouTube video player"></iframe>',
        after: '<iframe src="…/embed/a1" title="Video: product tour"></iframe>\n<iframe src="…/embed/b2" title="Video: how to return an order"></iframe>',
      },
    ],
    related: ["frame-title", "video-caption"],
  },

  "video-caption": {
    title: "<video> Elements Do Not Contain a Captions Track: Fix",
    description:
      "What the video captions accessibility error means, who relies on captions, and how to add a WebVTT captions track to a <video> element.",
    h1: "`<video>` elements do not contain a `<track>` element with `[kind=\"captions\"]`",
    lighthouse: "`<video>` elements do not contain a `<track>` element with `[kind=\"captions\"]`.",
    meaning: [
      "Captions are the on-screen text version of everything you hear in a video: the speech, who is speaking, and important sounds like a doorbell or laughter. In HTML they are added to a `<video>` with a `<track kind=\"captions\">` element that points at a caption file.",
      "This message means a `<video>` has no captions track. axe-core can’t tell whether the video has speech, whether it is decorative, or whether the captions are burned into the picture, so it reports this as “needs review” rather than a definite failure. If the video has meaningful audio and no captions, it fails success criterion 1.2.2 Captions (Prerecorded).",
    ],
    who: [
      "Deaf and hard-of-hearing people, who can’t follow the audio at all without captions. Captions also help people watching with the sound off (on a train, in an office), people whose first language is different, and people who understand better when they can read along.",
    ],
    find: [
      "Run the checker; each `<video>` without a captions track is listed under the items to review.",
      "In the page source, look inside each `<video>` for `<track kind=\"captions\" …>`.",
      "Play the video with the sound off. If you miss information, it needs captions.",
    ],
    steps: [
      "Create a caption file in WebVTT format (`.vtt`). Most video editors and many transcription services export it. Automatic captions are a starting point, but correct them by hand: names, numbers and technical words are often wrong.",
      "Add a `<track>` inside the `<video>` with `kind=\"captions\"`, the file in `src`, the language in `srclang`, and a `label` for the captions menu.",
      "Serve the `.vtt` file from the same site, or set up cross-origin access for it, or the browser won’t load it.",
      "For YouTube or Vimeo embeds, upload or correct captions on that service instead; this rule only checks `<video>` elements.",
      "If the video has no audio, or the audio carries no information (background music only), say so near the video. Then it doesn’t need captions.",
    ],
    examples: [
      {
        label: "Video with captions",
        before: '<video controls src="tour.mp4"></video>',
        after: '<video controls src="tour.mp4">\n  <track kind="captions" src="tour.en.vtt" srclang="en" label="English" default>\n</video>',
      },
    ],
    pitfalls: [
      "`kind=\"subtitles\"` is meant for translations for people who can hear; it doesn’t include sound descriptions. Use `kind=\"captions\"`.",
      "Captions burned into the video (open captions) do meet the need, even though this rule can’t see them. Note it so reviewers know.",
      "Captions don’t replace audio description for important visual information; that’s a separate requirement (1.2.5 at Level AA).",
    ],
    related: ["frame-title"],
  },

  list: {
    title: "Lists Do Not Contain Only <li> Elements: How to Fix",
    description:
      "Fix “Lists do not contain only <li> elements”: what it means, why screen readers miscount the list, and how to move other elements inside <li>.",
    h1: "Lists do not contain only `<li>` elements",
    lighthouse:
      "Lists do not contain only `<li>` elements and script supporting elements (`<script>` and `<template>`).",
    meaning: [
      "In HTML, the only things allowed directly inside a `<ul>` or `<ol>` are `<li>` items, plus `<script>` and `<template>`, which don’t show on the page. This message means a list has something else as a direct child: a `<div>`, a `<span>`, an `<a>`, a heading, a bare piece of text, or an element whose role has been changed away from list item.",
      "Screen readers announce lists by their items (“list, 5 items”) and let people jump from item to item. When other elements are mixed in, the count is wrong, items are skipped or merged, or the list is broken into pieces.",
    ],
    who: [
      "Screen-reader users, who rely on the list structure to know how many items there are and where each one starts. Menus, product grids and step-by-step instructions are often lists, so the effect can be big. Success criterion 1.3.1 Info and Relationships asks that structure people see is also in the code.",
    ],
    find: [
      "Run the checker; it outlines each faulty list and names the element that doesn’t belong.",
      "Inspect the list in DevTools and look at its direct children. Anything that isn’t `<li>`, `<script>` or `<template>` is the problem.",
      "Component libraries and CMS templates often wrap each item in an extra `<div>` for styling, or add a divider `<span>` between items.",
    ],
    steps: [
      "Move the extra element inside an `<li>`, or turn it into an `<li>`.",
      "For wrapper `<div>`s added for styling, put the class on the `<li>` instead and remove the wrapper.",
      "For dividers or decorations, draw them with CSS (a border or `::before`) rather than an element.",
      "Don’t put `role=\"presentation\"` or another role on an `<li>`; let it keep its list-item role.",
      "If the content isn’t really a list, use `<div>`s instead of `<ul>`.",
    ],
    examples: [
      {
        label: "Wrapper divs inside a list",
        before: '<ul class="menu">\n  <div class="item"><a href="/">Home</a></div>\n  <div class="item"><a href="/shop">Shop</a></div>\n</ul>',
        after: '<ul class="menu">\n  <li class="item"><a href="/">Home</a></li>\n  <li class="item"><a href="/shop">Shop</a></li>\n</ul>',
      },
      {
        label: "Divider between items",
        before: '<ul>\n  <li>Tea</li>\n  <span class="sep">|</span>\n  <li>Coffee</li>\n</ul>',
        after: '<ul class="with-separators">\n  <li>Tea</li>\n  <li>Coffee</li>\n</ul>\n.with-separators li + li::before { content: "| "; }',
      },
    ],
    pitfalls: [
      "Frameworks that render lists with a component can add wrappers you don’t see in your own code. Check the HTML the browser actually received.",
      "A `<ul>` with `role=\"list\"` or no role is checked; lists you give another role (for example `role=\"menu\"`) are checked by the ARIA rules instead.",
    ],
    related: ["listitem", "definition-list", "aria-required-children"],
  },

  listitem: {
    title: "List Items (<li>) Are Not Contained in <ul> or <ol>: Fix",
    description:
      "Fix the listitem accessibility error: why an <li> outside a <ul> or <ol> isn’t read as a list item, and how to wrap it correctly.",
    h1: "List items (`<li>`) are not contained within `<ul>`, `<ol>` or `<menu>` parent elements",
    lighthouse: "List items (`<li>`) are not contained within `<ul>`, `<ol>` or `<menu>` parent elements.",
    meaning: [
      "An `<li>` is a list item, and it only means something inside a list. This message means an `<li>` has a parent that isn’t a list: a `<div>`, a `<nav>`, the `<body>`, or a `<ul>` whose role was changed to something else.",
      "axe-core accepts a parent that is a `<ul>`, `<ol>` or `<menu>` (all of which are lists), any element with `role=\"list\"`, or a parent marked `role=\"none\"` or `role=\"presentation\"`.",
    ],
    who: [
      "Screen-reader users. A list item outside a list isn’t announced as part of a list, so they don’t hear how many items there are or get list navigation. This is part of success criterion 1.3.1 Info and Relationships.",
    ],
    find: [
      "Run the checker; it outlines each stray `<li>`.",
      "Inspect the element in DevTools and look at its parent. Often a wrapper `<div>` was added between the `<ul>` and the items, or the `<ul>` was given a `role` such as `navigation` or `tablist`.",
    ],
    steps: [
      "Wrap the items in a `<ul>` (unordered) or `<ol>` (numbered).",
      "If a wrapper element sits between the list and its items, remove it or move it outside the list.",
      "If the parent list has a role that isn’t `list` (for example `role=\"navigation\"`), remove that role. Put navigation roles on a `<nav>` around the list instead.",
    ],
    examples: [
      {
        label: "Items wrapped in a div instead of a list",
        before: '<div class="steps">\n  <li>Choose a plan</li>\n  <li>Pay</li>\n</div>',
        after: '<ol class="steps">\n  <li>Choose a plan</li>\n  <li>Pay</li>\n</ol>',
      },
      {
        label: "Navigation role on the list",
        before: '<ul role="navigation">\n  <li><a href="/">Home</a></li>\n</ul>',
        after: '<nav aria-label="Main">\n  <ul>\n    <li><a href="/">Home</a></li>\n  </ul>\n</nav>',
      },
    ],
    related: ["list", "dlitem", "aria-required-parent"],
  },

  "definition-list": {
    title: "<dl> Does Not Contain Only <dt> and <dd> Groups: Fix",
    description:
      "Fix the definition-list accessibility error: what may go inside a <dl>, why order matters, and how to group <dt> and <dd> correctly.",
    h1: "`<dl>`'s do not contain only properly-ordered `<dt>` and `<dd>` groups, `<script>`, `<template>` or `<div>` elements",
    lighthouse:
      "`<dl>`'s do not contain only properly-ordered `<dt>` and `<dd>` groups, `<script>`, `<template>` or `<div>` elements.",
    meaning: [
      "A description list (`<dl>`) holds pairs: a term (`<dt>`) followed by its description (`<dd>`), as in a glossary, product specifications or a “label: value” summary. Each group is one or more `<dt>` followed by one or more `<dd>`.",
      "This message means the `<dl>` has something else directly inside it (a `<p>`, a `<span>`, text), or the order is wrong, for example a `<dd>` before any `<dt>`. A `<div>` is allowed only to wrap a whole `<dt>`/`<dd>` group, and `<script>` and `<template>` are allowed because they don’t display.",
    ],
    who: [
      "Screen-reader users. Screen readers can announce the terms and their descriptions as related pairs, and some report how many items there are. A broken structure loses those connections, so a value can be read without its label (success criterion 1.3.1 Info and Relationships).",
    ],
    find: [
      "Run the checker; it outlines each faulty `<dl>`.",
      "Inspect the `<dl>` and read its direct children in order: each should be `<dt>`, `<dd>`, or a `<div>` that holds one group.",
    ],
    steps: [
      "Remove or move any element that isn’t `<dt>`, `<dd>`, `<div>`, `<script>` or `<template>`. Content belongs inside a `<dt>` or `<dd>`.",
      "Make sure every group starts with a `<dt>` and is followed by at least one `<dd>`.",
      "If you wrap groups in `<div>`s for styling, wrap each whole group, with only `<dt>` and `<dd>` inside the div.",
      "If the content isn’t really term/description pairs, use a different element, such as a list or a table.",
    ],
    examples: [
      {
        label: "Paragraph inside a description list",
        before: '<dl>\n  <p>Specifications</p>\n  <dt>Weight</dt><dd>1.2 kg</dd>\n</dl>',
        after: '<h3>Specifications</h3>\n<dl>\n  <dt>Weight</dt><dd>1.2 kg</dd>\n</dl>',
      },
      {
        label: "Groups wrapped for styling",
        before: '<dl>\n  <div><dt>Colour</dt></div>\n  <div><dd>Blue</dd></div>\n</dl>',
        after: '<dl>\n  <div><dt>Colour</dt><dd>Blue</dd></div>\n</dl>',
      },
    ],
    related: ["dlitem", "list", "listitem"],
  },

  dlitem: {
    title: "Definition List Items Are Not Wrapped in <dl>: How to Fix",
    description:
      "Fix the dlitem accessibility error: why <dt> and <dd> need a <dl> parent, and how to wrap terms and descriptions correctly.",
    h1: "Definition list items are not wrapped in `<dl>` elements",
    lighthouse: "Definition list items are not wrapped in `<dl>` elements",
    meaning: [
      "The `<dt>` (term) and `<dd>` (description) elements only make sense inside a description list, `<dl>`. This message means a `<dt>` or `<dd>` sits somewhere else: directly in a `<div>`, a `<section>`, or a `<dl>` whose role was changed.",
      "axe-core accepts a `<dt>` or `<dd>` whose parent is a `<dl>`, or a plain `<div>` that is itself directly inside a `<dl>` (the allowed way to group pairs for styling).",
    ],
    who: [
      "Screen-reader users: outside a `<dl>`, the term and description lose their relationship and aren’t announced as a pair (success criterion 1.3.1 Info and Relationships).",
    ],
    find: [
      "Run the checker; it outlines each stray `<dt>` or `<dd>`.",
      "Inspect it in DevTools and look at the parent (and the grandparent, if the parent is a `<div>`).",
    ],
    steps: [
      "Wrap the `<dt>`/`<dd>` pairs in a `<dl>`.",
      "If they are already in a `<div>` for styling, make sure that `<div>` sits directly inside the `<dl>` and has no `role`.",
      "If the `<dl>` has a role such as `role=\"list\"` that isn’t needed, remove it; roles other than `list`, `none` or `presentation` break the structure.",
    ],
    examples: [
      {
        label: "Pairs without a list",
        before: '<div class="specs">\n  <dt>Size</dt><dd>Medium</dd>\n</div>',
        after: '<dl class="specs">\n  <dt>Size</dt><dd>Medium</dd>\n</dl>',
      },
    ],
    related: ["definition-list", "listitem"],
  },

  "th-has-data-cells": {
    title: "<th> Elements Do Not Have Data Cells They Describe: Fix",
    description:
      "Fix the th-has-data-cells error: why a table header with no data cells confuses screen readers, and how to fix headers, spans and layout tables.",
    h1: "`<th>` elements and elements with `[role=\"columnheader\"/\"rowheader\"]` do not have data cells they describe",
    lighthouse:
      "`<th>` elements and elements with `[role=\"columnheader\"/\"rowheader\"]` do not have data cells they describe.",
    meaning: [
      "In a data table, a header cell (`<th>`) labels the cells in its column or row. When a screen-reader user moves through the table, it reads the header along with each cell: “Price, 12 euros”. This message means a header doesn’t label any data cell: its column or row is empty, it is the last row with nothing below, or the table’s structure doesn’t line up.",
      "axe-core reports this as “needs review” rather than a definite failure, because tables built with spans or `headers` attributes are hard to judge automatically. Check the table by hand.",
    ],
    who: [
      "Screen-reader users reading tables cell by cell. A header without cells is announced in the wrong place or not at all, and the real data may end up with no header (success criterion 1.3.1 Info and Relationships).",
    ],
    find: [
      "Run the checker; it outlines the table and the header cells it couldn’t match to data.",
      "Look at that header: is its column or row empty? Is it a heading for the whole table squeezed into a cell? Does a `colspan` or `rowspan` shift the columns?",
    ],
    steps: [
      "If a header has no data under or beside it, remove it, or fill in its cells (use “None” or “N/A” instead of leaving cells empty, if that’s what it means).",
      "If a header is really a title for the whole table, move it into a `<caption>` instead of a `<th>` row spanning every column.",
      "If the table is only used for layout, not data, rebuild it with CSS, or at least change `<th>` to `<td>` and add `role=\"presentation\"` to the table.",
      "For complex tables with spans, give headers `id`s and point each data cell at them with the `headers` attribute.",
    ],
    examples: [
      {
        label: "Table title as a header row",
        before: '<table>\n  <tr><th colspan="2">Opening hours</th></tr>\n  <tr><th>Mon–Fri</th><td>9:00–17:00</td></tr>\n</table>',
        after: '<table>\n  <caption>Opening hours</caption>\n  <tr><th scope="row">Mon–Fri</th><td>9:00–17:00</td></tr>\n</table>',
      },
    ],
    related: ["td-headers-attr", "empty-table-header"],
  },

  "td-headers-attr": {
    title: "Table Cell headers Attribute Refers to a Missing id: Fix",
    description:
      "Fix the td-headers-attr error: how the headers attribute works, why it must point at <th> ids in the same table, and how to correct it.",
    h1: "Cells in a `<table>` element that use the `[headers]` attribute refer to an element `id` not found within the same table",
    lighthouse:
      "Cells in a `<table>` element that use the `[headers]` attribute refer to an element `id` not found within the same table.",
    meaning: [
      "In complex tables, a data cell can name its own headers with the `headers` attribute: a space-separated list of the `id`s of the header cells that describe it. Screen readers then read those headers with the cell.",
      "This message means a cell’s `headers` points at an `id` that isn’t a cell in the same table, points at a cell that isn’t a header, or points at the cell itself. Those references are ignored, so the cell loses its headers. (An empty `headers` attribute is reported as needing review.)",
    ],
    who: [
      "Screen-reader users reading the table cell by cell. They hear data without the headers that explain it: a number with no idea which column or row it belongs to (success criterion 1.3.1 Info and Relationships).",
    ],
    find: [
      "Run the checker; it outlines the table and the cells whose references are broken.",
      "For each flagged cell, read its `headers` value and search the table for each `id`. Typos, ids copied from another table, and ids that changed when the table was regenerated are common causes.",
    ],
    steps: [
      "Make each id in `headers` match the `id` of a `<th>` in the same table.",
      "Point only at header cells (`<th>`, or cells with a columnheader or rowheader role), never at another data cell or the cell itself.",
      "Keep ids unique on the page; if the same table template is used twice, prefix the ids per table.",
      "For simple tables (one header row and/or one header column), you don’t need `headers` at all: remove it and use `<th scope=\"col\">` and `<th scope=\"row\">`.",
    ],
    examples: [
      {
        label: "Typo in a header id",
        before: '<tr><th id="q1">Q1</th></tr>\n<tr><td headers="Q1 sales">1,200</td></tr>',
        after: '<tr><th id="q1">Q1</th></tr>\n<tr><th id="sales" scope="row">Sales</th><td headers="q1 sales">1,200</td></tr>',
      },
    ],
    pitfalls: ["Ids are case-sensitive: `headers=\"Q1\"` does not match `id=\"q1\"`."],
    related: ["th-has-data-cells", "duplicate-id-aria", "empty-table-header"],
  },

  "empty-table-header": {
    title: "Table Header Text Should Not Be Empty: How to Fix",
    description:
      "Fix the empty-table-header warning: why a blank <th> is a problem for screen readers, and when to use visible text or a plain <td> instead.",
    h1: "Table header text should not be empty",
    meaning: [
      "A table header cell (`<th>`, or a cell with a columnheader or rowheader role) is the label for its column or row. This message means a header cell has no visible text. axe-core checks for visible text here, so an `aria-label` alone doesn’t pass this rule.",
      "It’s a best practice from axe-core, not a WCAG failure on its own. Lighthouse has no audit with this wording.",
    ],
    who: [
      "Screen-reader users: when they move through the table, the empty header is announced as nothing, so the cells in that column have no label. Sighted people also see an unlabelled column, for example a column of buttons or checkboxes with no heading.",
    ],
    find: [
      "Run the checker with “Also show best-practice suggestions” ticked; it outlines each empty header.",
      "Common places: the top-left corner cell of a table, a column of action buttons (Edit, Delete), a column of checkboxes, or an icon used as a header.",
    ],
    steps: [
      "Give the header visible text that says what the column or row holds (“Actions”, “Select”, “Status”).",
      "If the design really needs the header to look empty, text hidden with a visually-hidden class still helps screen-reader users, but axe-core only counts visible text, so this warning will stay. Visible text is better for everyone.",
      "If the cell isn’t really a header (like the empty top-left corner), make it a `<td>` instead of a `<th>`.",
      "If the header holds only an icon, add text next to the icon, or alt text if the icon is an image.",
    ],
    examples: [
      {
        label: "Empty corner cell and action column",
        before: '<tr><th></th><th>Name</th><th></th></tr>',
        after: '<tr><td></td><th scope="col">Name</th><th scope="col">Actions</th></tr>',
      },
    ],
    related: ["th-has-data-cells", "td-headers-attr", "empty-heading"],
  },
};

