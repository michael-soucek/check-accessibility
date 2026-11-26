// Fix guide articles: images, colour, links, buttons and form fields.
import type { RuleArticle } from "./types";

export const ARTICLES_IMAGES_FORMS: Record<string, RuleArticle> = {
  "image-alt": {
    title: "Image Elements Do Not Have [alt] Attributes: How to Fix",
    description:
      "What “Image elements do not have [alt] attributes” means, who it affects, and how to write alt text or mark an image as decorative, with examples.",
    h1: "Image elements do not have `[alt]` attributes",
    lighthouse: "Image elements do not have `[alt]` attributes",
    meaning: [
      "Every `<img>` needs a text alternative: words that stand in for the picture when someone can’t see it. The usual place for it is the `alt` attribute. This message means at least one image has no `alt` at all (and no `aria-label`, `aria-labelledby` or `title` either), so there is nothing for assistive technology to read.",
      "A missing `alt` is different from an empty one. `alt=\"\"` is a deliberate signal that the image is decorative and can be skipped, and it passes this check. A missing `alt` tells the screen reader nothing, so many of them read out the file name instead (“IMG underscore 4032 dot jpeg”).",
      "The check also fails an `alt` that contains only spaces, because that is neither a description nor a clear “skip me”.",
    ],
    who: [
      "Blind people using a screen reader miss whatever the image shows or does: a product photo, a chart, a logo that links home. People who turn images off to save data, and search engines, see the alt text instead of the image too.",
    ],
    find: [
      "Run the checker: each image without alt text is listed with its file name, a screenshot outline and a selector.",
      "In Chrome, right-click the image, choose Inspect, and look at the `<img>` tag for an `alt` attribute.",
      "Images added by a content management system (a blog editor, a shop’s product feed) are the usual culprits. Check the field called “alt text” or “alternative text” in the editor.",
    ],
    steps: [
      "Decide what the image is for. If it carries information (a photo of the product, a diagram, a picture of text), write alt text that gives the same information in a short sentence or phrase.",
      "If the image is a link or a button, describe where it goes or what it does (“Home”, “Download the brochure”), not what it looks like.",
      "If the image is decoration (a background flourish, a stock photo that adds nothing, an icon next to text that already says the same thing), give it `alt=\"\"` with nothing between the quotes.",
      "For a complex image like a chart, keep the alt short (“Bar chart of sales by month”) and put the full data in the text or a table next to it.",
      "Scan again to confirm every image now has an `alt`.",
    ],
    examples: [
      {
        label: "An informative image",
        before: '<img src="team.jpg">',
        after: '<img src="team.jpg" alt="Our five-person support team in the office">',
      },
      {
        label: "A decorative image",
        before: '<img src="divider-swirl.png">',
        after: '<img src="divider-swirl.png" alt="">',
      },
    ],
    pitfalls: [
      "Don’t start with “Image of” or “Picture of”: screen readers already say it’s an image.",
      "Don’t paste the file name or keywords for search engines into the alt. Write it for a person.",
      "`alt=\"\"` is right for decoration but wrong for an image that is the only content of a link: the link then has no name. That link would fail the link rule instead.",
      "Passing this check means every image has some alt text. It can’t tell whether the text is accurate. That part needs a person to look.",
    ],
    related: ["image-redundant-alt", "role-img-alt", "svg-img-alt", "input-image-alt", "link-name"],
  },

  "input-image-alt": {
    title: "<input type=\"image\"> Elements Do Not Have [alt] Text: Fix",
    description:
      "Why an image button (<input type=\"image\">) needs alt text, who is affected when it is missing, and how to fix it with alt text that names the action.",
    h1: "`<input type=\"image\">` elements do not have `[alt]` text",
    lighthouse: "`<input type=\"image\">` elements do not have `[alt]` text",
    meaning: [
      "An `<input type=\"image\">` is a form submit button drawn with a picture: a magnifying glass for search, an arrow for “Go”. Because it is a button, it needs a name, and for this element the name comes from its `alt` attribute.",
      "This message means an image button has no `alt` (or an empty one), and no `aria-label`, `aria-labelledby`, `title` or `<label>` either. Unlike a decorative `<img>`, an empty `alt=\"\"` doesn’t help here: the button still does something, so it still needs words.",
    ],
    who: [
      "Screen-reader users hear “button” or the image’s file name and have to guess whether it searches, submits or cancels. Voice-control users can’t name it to press it.",
    ],
    find: [
      "Run the checker, or search the page source for `type=\"image\"`.",
      "Search boxes, newsletter sign-up forms and old “Buy now” buttons often use this element.",
    ],
    steps: [
      "Add an `alt` attribute that says what the button does when pressed: “Search”, “Subscribe”, “Add to basket”.",
      "Describe the action, not the picture. “Magnifying glass” tells the user nothing about what will happen.",
      "Better still, consider a normal `<button>` with visible text, or with an icon and an `aria-label`. It is easier to style and to make accessible.",
    ],
    examples: [
      {
        label: "Search button",
        before: '<input type="image" src="magnifier.png">',
        after: '<input type="image" src="magnifier.png" alt="Search">',
      },
    ],
    pitfalls: [
      "`alt=\"\"` fails this check on purpose: an image button is never decoration.",
      "If the same picture appears as a plain `<img>` elsewhere, that one may correctly have different alt text. The alt on the button is about the action.",
    ],
    related: ["image-alt", "button-name", "input-button-name"],
  },

  "role-img-alt": {
    title: "[role=\"img\"] Elements Must Have Alternative Text: Fix",
    description:
      "An element with role=\"img\" has no text alternative. What that means, who it affects, and how to fix it with aria-label or aria-labelledby.",
    h1: "`[role=\"img\"]` and `[role=\"image\"]` elements must have alternative text",
    meaning: [
      "`role=\"img\"` tells assistive technology to treat an element (often a `<div>` or `<span>` with a CSS background, an emoji group or an icon font) as a single picture. Once it is a picture, the content inside is hidden from screen readers, so the only name it can have comes from `aria-label`, `aria-labelledby` or `title`.",
      "This message means such an element has none of those, so it is announced as just “image” or skipped. It doesn’t cover real `<img>`, `<svg>`, `<input>` or `<object>` elements, which have their own rules.",
    ],
    who: [
      "Screen-reader users hear “image” with no description and miss whatever the picture says, such as a star rating, a chart or a flag next to a language name.",
    ],
    find: [
      "Run the checker, or search the page source for `role=\"img\"`.",
      "Look for icon fonts, CSS background images and chart libraries that add `role=\"img\"` to a container.",
    ],
    steps: [
      "If the element carries meaning, add `aria-label` with the same information in words (“Rated 4 out of 5”).",
      "If the description is already visible on the page, point `aria-labelledby` at the id of that text instead.",
      "If the element is only decoration, remove `role=\"img\"` and add `aria-hidden=\"true\"` so it is skipped.",
    ],
    examples: [
      {
        label: "Star rating drawn with CSS",
        before: '<div role="img" class="stars stars-4"></div>',
        after: '<div role="img" class="stars stars-4" aria-label="Rated 4 out of 5"></div>',
      },
    ],
    pitfalls: [
      "Text inside the element doesn’t count: `role=\"img\"` hides it. Put the words in `aria-label`.",
      "Don’t add `role=\"img\"` to decoration just to group it. Use `aria-hidden=\"true\"` instead.",
    ],
    related: ["image-alt", "svg-img-alt", "object-alt"],
  },

  "svg-img-alt": {
    title: "SVG Elements With an img Role Have No Text Alternative: Fix",
    description:
      "Why an <svg role=\"img\"> needs a name, who is affected when it has none, and how to fix it with a <title> or aria-label, with examples.",
    h1: "SVG elements with an `img` role do not have an accessible text alternative",
    lighthouse: "SVG elements with an `img` role do not have an accessible text alternative",
    meaning: [
      "Inline `<svg>` graphics are common for logos, icons and charts. Adding `role=\"img\"` tells screen readers to treat the whole SVG as one picture, which is usually the right thing. But a picture needs a name, and this message means the SVG has none.",
      "An SVG can get its name from a `<title>` element inside it (as its first child), from `aria-label`, from `aria-labelledby`, or from a `title` attribute. The check also covers the SVG-specific graphics roles (`graphics-document`, `graphics-symbol`).",
    ],
    who: [
      "Screen-reader users hear “image” or “graphic” and nothing else, so they miss what a logo, chart or status icon means.",
    ],
    find: [
      "Run the checker, or search the source for `<svg` with `role=\"img\"`.",
      "Icon libraries and chart tools often output the role without a title, so check the component’s options for a “title” or “label” setting.",
    ],
    steps: [
      "Add `aria-label` to the `<svg>` with what it shows or means, or add a `<title>` as the very first child of the SVG.",
      "For a chart, keep the name short and put the numbers in text or a table next to it.",
      "If the SVG is decoration, or an icon next to text that already says the same thing, remove `role=\"img\"` and add `aria-hidden=\"true\"` instead.",
    ],
    examples: [
      {
        label: "Logo",
        before: '<svg role="img" viewBox="0 0 120 40">…</svg>',
        after: '<svg role="img" viewBox="0 0 120 40" aria-label="Acme">…</svg>',
      },
      {
        label: "Using a title element",
        before: '<svg role="img" viewBox="0 0 24 24">\n  <path d="…"/>\n</svg>',
        after: '<svg role="img" viewBox="0 0 24 24">\n  <title>Warning</title>\n  <path d="…"/>\n</svg>',
      },
    ],
    pitfalls: [
      "A `<title>` that isn’t the first child is ignored by some browsers. Put it first.",
      "If the SVG is inside a link or button, it’s often simpler to hide the SVG (`aria-hidden=\"true\"`) and give the link or button the `aria-label`.",
    ],
    related: ["image-alt", "role-img-alt", "button-name", "link-name"],
  },

  "object-alt": {
    title: "<object> Elements Do Not Have Alternate Text: How to Fix",
    description:
      "What “<object> elements do not have alternate text” means, who is affected, and how to name an embedded object with aria-label or title.",
    h1: "`<object>` elements do not have alternate text",
    lighthouse: "`<object>` elements do not have alternate text",
    meaning: [
      "The `<object>` element embeds another file into the page: an SVG drawing, a PDF, a video player, an old plug-in. Screen readers can’t always look inside it, so the object itself needs a name that says what it is.",
      "This message means an `<object>` with a `data` file has loaded but has no `aria-label`, `aria-labelledby` or `title`, and isn’t marked as decorative. axe only checks objects that actually loaded: if the browser is showing the fallback content inside the `<object>` tags instead, the check doesn’t apply.",
    ],
    who: [
      "Screen-reader users reach an unnamed embedded item and can’t tell whether it is a map, a document or an advert, or whether it matters.",
    ],
    find: [
      "Run the checker, or search the page source for `<object`.",
      "Older embed code from map, video and document services sometimes still uses it.",
    ],
    steps: [
      "Add `aria-label` (or a `title` attribute) that says what the embedded content is: “Floor plan of the ground floor”, “2025 annual report (PDF)”.",
      "If the content is important, also give the same information as normal text or a download link next to it, since not every user can operate what’s inside.",
      "If the object is purely decorative, add `role=\"presentation\"`.",
      "Where possible, use a more specific element: `<img>` for an SVG picture, `<iframe>` with a `title` for a document or player.",
    ],
    examples: [
      {
        label: "Embedded SVG drawing",
        before: '<object data="floorplan.svg" type="image/svg+xml"></object>',
        after: '<object data="floorplan.svg" type="image/svg+xml"\n        aria-label="Floor plan of the ground floor"></object>',
      },
    ],
    pitfalls: [
      "Text between `<object>` and `</object>` is fallback content shown only when the object fails to load. It doesn’t name a loaded object.",
    ],
    related: ["image-alt", "frame-title", "role-img-alt"],
  },

  "image-redundant-alt": {
    title: "Image Elements Have [alt] Attributes That Are Redundant Text",
    description:
      "Why alt text that repeats the text next to an image makes screen readers say it twice, and how to fix it with alt=\"\" or a better description.",
    h1: "Image elements have `[alt]` attributes that are redundant text",
    lighthouse: "Image elements have `[alt]` attributes that are redundant text.",
    meaning: [
      "This is a best-practice suggestion, not a WCAG failure. It means an image’s alt text is exactly the same as the visible text of the link, button, paragraph, list item or table cell it sits in. A screen reader reads both, so the user hears the same words twice: “Shoes, Shoes”.",
      "axe compares the alt text with the whole visible text of the nearest enclosing link, button, `<p>`, `<li>`, `<td>` or `<th>`, ignoring capital letters. It flags only an exact match.",
    ],
    who: [
      "Screen-reader users hear repeated words on every such link or card. On a product grid with dozens of items, that doubles the listening time and makes the page harder to skim.",
    ],
    find: [
      "Run the checker with “Also show best-practice suggestions” ticked.",
      "Look at cards and links that have both a picture and a caption, such as product tiles, team members and article teasers.",
    ],
    steps: [
      "If the image adds nothing beyond the text next to it, set `alt=\"\"` so it is skipped.",
      "If the image shows something the text doesn’t say, write alt text about that extra information instead of repeating the caption.",
    ],
    examples: [
      {
        label: "Product link with image and caption",
        before: '<a href="/shoes">\n  <img src="shoes.jpg" alt="Shoes">\n  Shoes\n</a>',
        after: '<a href="/shoes">\n  <img src="shoes.jpg" alt="">\n  Shoes\n</a>',
      },
    ],
    pitfalls: [
      "Only set `alt=\"\"` when the text really sits in the same link or button. If the image is the only thing in the link, it needs its alt text.",
    ],
    related: ["image-alt", "link-name"],
  },

  "color-contrast": {
    title: "Background and Foreground Colors: Low Contrast Ratio Fix",
    description:
      "What “Background and foreground colors do not have a sufficient contrast ratio” means, the 4.5:1 and 3:1 rules, and how to pick colours that pass.",
    h1: "Background and foreground colors do not have a sufficient contrast ratio",
    lighthouse: "Background and foreground colors do not have a sufficient contrast ratio.",
    meaning: [
      "WCAG asks that text stands out enough from its background to be read. It measures this with a contrast ratio between the two colours, from 1:1 (the same colour) to 21:1 (black on white). This message means some text on the page is below the minimum.",
      "The minimum is 4.5:1 for normal text and 3:1 for large text. Large means at least 24 CSS pixels (18pt), or at least about 18.7 pixels (14pt) if it is bold. The check looks at the real colours the browser draws, including semi-transparent colours and backgrounds inherited from parent elements.",
      "Some text is exempt: disabled controls, purely decorative text, and logos. When text sits on a background image or gradient, axe can’t always work out the background colour, so it marks the text “needs review” instead of failing it.",
    ],
    who: [
      "About one in twelve men and one in two hundred women have some colour-vision deficiency, and many more people have low vision or ageing eyes. Low contrast also hurts anyone reading a phone outdoors or on a dim laptop screen.",
    ],
    find: [
      "Run the checker: each failing piece of text is listed with its current ratio, the colours involved, and the closest colour that would pass.",
      "In Chrome DevTools, inspect the text and click the colour swatch next to `color` in the Styles pane: it shows the contrast ratio and the AA and AAA lines.",
      "Typical culprits: light grey body text, placeholder-style hints, white text on brand colours like orange or light blue, and text over photos.",
    ],
    steps: [
      "Note the text size: is the minimum 4.5:1 or 3:1 for this text?",
      "Darken the text colour, or lighten the background (or the other way round for light text on dark), until the ratio meets the minimum. Small changes in lightness are usually enough; the hue can stay the same.",
      "Try the pair in our contrast checker, which suggests the nearest passing colour, then update the colour in your stylesheet or theme settings.",
      "Check the hover, focus and visited states too: they need the same contrast.",
      "For text over images, add a solid or semi-opaque background behind the text, or a dark overlay on the image.",
    ],
    examples: [
      {
        label: "Grey text on white",
        before: "p { color: #999999; } /* 2.85:1 on white */",
        after: "p { color: #595959; } /* 7:1 on white */",
      },
      {
        label: "White text on an orange button",
        before: ".button { background: #ff8c00; color: #fff; } /* 2.3:1 */",
        after: ".button { background: #b35c00; color: #fff; } /* 4.7:1 */",
      },
    ],
    pitfalls: [
      "Rounding up isn’t allowed: 4.49:1 fails. Tools that show one decimal place can hide this.",
      "Making text bold doesn’t help unless it is also at least about 18.7px. Bold 14px text still needs 4.5:1.",
      "Text over a photo can pass on one screen size and fail on another as the image crops differently. A solid background behind the text is the reliable fix.",
      "Icons, input borders and chart lines aren’t checked by this rule, but WCAG 1.4.11 asks for 3:1 for those too.",
    ],
    related: ["link-in-text-block"],
  },

  "link-name": {
    title: "Links Do Not Have a Discernible Name: How to Fix",
    description:
      "What “Links do not have a discernible name” means, why icon and image links cause it, and how to fix it with text, alt text or aria-label.",
    h1: "Links do not have a discernible name",
    lighthouse: "Links do not have a discernible name",
    meaning: [
      "Every link needs a name: the words a screen reader announces and that a user can pick from a list of links. Normally it is the link’s text. This message means at least one `<a href>` has no text that assistive technology can read, and no `aria-label`, `aria-labelledby` or `title` either.",
      "It almost always comes from links that contain only an icon (social media logos, a cart, a home icon), an image without alt text, or nothing at all (a clickable card made with an empty link stretched over it with CSS).",
    ],
    who: [
      "Screen-reader users hear “link” and nothing else, or a long web address, and can’t tell where it goes. Many screen-reader users browse a page by its list of links, where an unnamed one is useless. Voice-control users can’t say its name to follow it.",
    ],
    find: [
      "Run the checker: each unnamed link is listed with its address (href), a screenshot outline and a selector.",
      "In Chrome DevTools, inspect the link and open the Accessibility pane: the “Name” is empty.",
      "Check social icons in the footer, logo links in the header, “card” links on listing pages, and links that wrap only an `<svg>`.",
    ],
    steps: [
      "If there is room, give the link visible text. It helps everyone, not just screen-reader users.",
      "If the link wraps an image, give the image alt text that says where the link goes (“Acme home”, “Instagram”).",
      "For an icon-only link (SVG or icon font), add `aria-label` to the link and `aria-hidden=\"true\"` to the icon.",
      "For a clickable card, put the link around the card’s heading text rather than adding an empty link on top.",
    ],
    examples: [
      {
        label: "Icon link",
        before: '<a href="/cart"><svg>…</svg></a>',
        after: '<a href="/cart" aria-label="Shopping cart">\n  <svg aria-hidden="true">…</svg>\n</a>',
      },
      {
        label: "Image link",
        before: '<a href="/"><img src="logo.png"></a>',
        after: '<a href="/"><img src="logo.png" alt="Acme home"></a>',
      },
    ],
    pitfalls: [
      "A name like “click here” or “read more” passes this check but still fails people browsing by links, who hear ten identical “read more” links. Say where the link goes.",
      "Links that are hidden from screen readers but can still get keyboard focus also fail here: hide them from the keyboard too, or give them a name.",
      "A `title` attribute counts as a name, so the check passes, but it shows only on hover. Prefer visible text or `aria-label`.",
    ],
    related: ["button-name", "image-alt", "aria-command-name", "link-in-text-block"],
  },

  "link-in-text-block": {
    title: "Links Rely on Color to Be Distinguishable: How to Fix",
    description:
      "What “Links rely on color to be distinguishable” means, who can’t see such links, and how to fix it with underlines or 3:1 contrast.",
    h1: "Links rely on color to be distinguishable",
    lighthouse: "Links rely on color to be distinguishable.",
    meaning: [
      "When a link sits inside a paragraph, people need some way to tell it apart from the words around it. If the only difference is the colour, people who can’t see that colour difference don’t know there is a link. WCAG 1.4.1 says colour must not be the only way information is shown.",
      "axe passes a link in a block of text if it looks different in a way other than colour: an underline, a border, a different font, weight, style or size, or a background image. Failing that, it accepts a link whose colour has a contrast of at least 3:1 with the surrounding text. Otherwise the link fails.",
      "It only checks links inside running text. Links in navigation menus or buttons that stand on their own aren’t covered.",
    ],
    who: [
      "People with colour-vision deficiencies, people with low vision, and anyone on a low-quality or glare-covered screen may not see a slightly different blue as a link, and miss it.",
    ],
    find: [
      "Run the checker: each failing link is listed with the paragraph it sits in.",
      "Look for site-wide CSS like `a { text-decoration: none; }`, often added by a theme to make links look “clean”.",
    ],
    steps: [
      "Underline links that sit inside paragraphs and lists of text. This is the simplest and most reliable fix.",
      "If the design really can’t have underlines, make the link colour at least 3:1 against the surrounding text colour (while still 4.5:1 against the background), and add an underline or other visual change on hover and keyboard focus.",
      "Keep the underline off navigation menus and buttons if you like; this rule is only about links within text.",
    ],
    examples: [
      {
        label: "Links in paragraphs",
        before: "a { color: #1a5fb4; text-decoration: none; }",
        after: "p a, li a { text-decoration: underline; }",
      },
    ],
    pitfalls: [
      "Meeting 3:1 between the link and the text is hard while also meeting 4.5:1 against a white background: near-black text leaves little room. Underlines avoid the problem.",
      "A border-bottom that only appears on hover doesn’t help: the link has to be distinguishable before anyone hovers over it.",
    ],
    related: ["color-contrast", "link-name"],
  },

  "input-button-name": {
    title: "Input Buttons Do Not Have Discernible Text: How to Fix",
    description:
      "What “Input buttons do not have discernible text” means for <input type=\"submit\">, \"button\" and \"reset\", and how to fix it with a value.",
    h1: "Input buttons do not have discernible text",
    lighthouse: "Input buttons do not have discernible text.",
    meaning: [
      "An `<input type=\"submit\">`, `type=\"button\"` or `type=\"reset\"` shows the text in its `value` attribute and uses it as its name. This message means one of these buttons has an empty `value` (or one with only spaces) and nothing else gives it a name, so it is announced as just “button”.",
      "A `submit` or `reset` input with no `value` attribute at all is fine: the browser shows and announces its default text (“Submit”, “Reset”). The problem is a `value` that is present but empty, or a `type=\"button\"` with no value, which has no default text.",
    ],
    who: [
      "Screen-reader users don’t know whether the button sends, saves, clears or cancels the form. Voice-control users can’t say its name to press it. Sighted users often see an empty or icon-only button too.",
    ],
    find: [
      "Run the checker, or search the page source for `<input type=\"submit\"`, `type=\"button\"` and `type=\"reset\"`.",
      "Look for buttons styled with a background image instead of text, which is a common reason for an empty `value`.",
    ],
    steps: [
      "Put the button’s words in its `value` attribute: `value=\"Send message\"`.",
      "If the design uses an icon, consider switching to a `<button>` element, which can hold an icon and visually hidden text, or take an `aria-label`.",
      "Run the check again.",
    ],
    examples: [
      {
        label: "Submit button with an empty value",
        before: '<input type="submit" value="" class="send-icon">',
        after: '<input type="submit" value="Send message">',
      },
    ],
    pitfalls: [
      "An `aria-label` also passes, but then the visible button and the spoken name can drift apart. Use `value` when the button shows text.",
      "Buttons made with the `<button>` element are covered by a separate rule.",
    ],
    related: ["button-name", "input-image-alt", "label"],
  },

  label: {
    title: "Form Elements Do Not Have Associated Labels: How to Fix",
    description:
      "What “Form elements do not have associated labels” means, why placeholders aren’t labels, and how to connect a <label> to each field.",
    h1: "Form elements do not have associated labels",
    lighthouse: "Form elements do not have associated labels",
    meaning: [
      "Every text box, checkbox, radio button and text area needs a label that is connected to it in the code, not just placed near it. When a screen reader lands on the field, it reads that label. This message means at least one `<input>` or `<textarea>` has no name from any source.",
      "A label can be connected by matching `for` and `id` (`<label for=\"email\">` and `<input id=\"email\">`), by wrapping the field inside the `<label>`, or with `aria-label` or `aria-labelledby`. A `title` also counts.",
      "As a last resort axe also accepts a non-empty `placeholder` as the name, so a field with only a placeholder passes this check. It is still a poor label: it disappears as soon as someone types, is usually low contrast, and isn’t announced reliably by every screen reader.",
    ],
    who: [
      "Screen-reader users hear “edit text, blank” with no idea what to type. Voice-control users can’t say “click Email”. People with memory or attention difficulties lose track of what a field was for once the placeholder vanishes. A connected label also makes the label clickable, which gives everyone a bigger target, especially for checkboxes.",
    ],
    find: [
      "Run the checker: each unlabelled field is listed with a screenshot outline and a selector.",
      "In Chrome DevTools, inspect the field and look at “Name” in the Accessibility pane.",
      "Common causes: a label with a `for` that doesn’t match the field’s `id` (a typo, or ids that a page builder changed), text placed next to the field in a `<div>` or `<span>` instead of a `<label>`, and search boxes with only a magnifying glass icon.",
    ],
    steps: [
      "Give every field a visible `<label>`, and connect it with `for` set to the field’s `id`, or by putting the field inside the label.",
      "Check that each `id` is unique on the page, so the label attaches to the right field.",
      "Where the design has no room for visible text (a single search box beside a Search button), use `aria-label=\"Search\"` on the field.",
      "Keep any hint (“At least 12 characters”) outside the label and connect it with `aria-describedby`, so it is read after the label.",
    ],
    examples: [
      {
        label: "Label connected with for and id",
        before: '<p>Email</p>\n<input type="email" id="email">',
        after: '<label for="email">Email</label>\n<input type="email" id="email">',
      },
      {
        label: "Field wrapped in its label",
        before: '<input type="checkbox"> Send me the newsletter',
        after: '<label>\n  <input type="checkbox"> Send me the newsletter\n</label>',
      },
    ],
    pitfalls: [
      "A label that is hidden with `display: none` doesn’t count. Use a visually-hidden class if the label must be invisible.",
      "Hidden inputs (`type=\"hidden\"`) and buttons aren’t checked by this rule; buttons have their own.",
      "Passing the check doesn’t mean the label is clear. “Field 1” passes; “Postcode” helps.",
    ],
    related: ["select-name", "form-field-multiple-labels", "aria-input-field-name", "autocomplete-valid", "label-content-name-mismatch"],
  },

  "select-name": {
    title: "Select Elements Do Not Have Associated Label Elements: Fix",
    description:
      "What “Select elements do not have associated label elements” means, who it affects, and how to label a <select> dropdown, with an example.",
    h1: "Select elements do not have associated label elements",
    lighthouse: "Select elements do not have associated label elements.",
    meaning: [
      "A `<select>` dropdown needs a label connected to it, just like a text box, so assistive technology can say what is being chosen. This message means a dropdown has no `<label>` connected by `for`/`id` or by wrapping, and no `aria-label`, `aria-labelledby` or `title`.",
      "The first option (“Choose…”, “Select a country”) is not a label: it is one of the values, and it is replaced by whatever the user picks.",
    ],
    who: [
      "Screen-reader users hear “combo box, United States” without knowing whether it’s the country of delivery, billing or birth. Voice-control users can’t name the dropdown to open it.",
    ],
    find: [
      "Run the checker, or inspect each dropdown in DevTools and look at “Name” in the Accessibility pane.",
      "Filters and sorting controls (“Sort by”) on shop and search pages are common culprits.",
    ],
    steps: [
      "Add a `<label>` with `for` matching the select’s `id`.",
      "If there is no room for visible text, use `aria-label` on the select, but visible labels are better for everyone.",
    ],
    examples: [
      {
        label: "Sort dropdown",
        before: '<select id="sort">\n  <option>Sort by</option>\n  <option>Price</option>\n</select>',
        after: '<label for="sort">Sort by</label>\n<select id="sort">\n  <option>Relevance</option>\n  <option>Price</option>\n</select>',
      },
    ],
    pitfalls: [
      "Custom dropdowns built from `<div>`s with ARIA roles aren’t covered by this rule; they fall under the ARIA input field rule.",
    ],
    related: ["label", "aria-input-field-name"],
  },

  "form-field-multiple-labels": {
    title: "Form Fields Have Multiple Labels: How to Fix",
    description:
      "What “Form fields have multiple labels” means, why browsers and screen readers read them differently, and how to fix it with one label and a hint.",
    h1: "Form fields have multiple labels",
    lighthouse: "Form fields have multiple labels",
    meaning: [
      "A form field should have exactly one `<label>`. This message means more than one label points at the same field: two `<label for=\"…\">` with the same id, or a label wrapping the field plus another label pointing at it.",
      "Browsers and screen readers combine multiple labels differently: some read all of them, some only the first, some only the last. So different people hear different things.",
      "Because the result depends on the screen reader, axe usually reports this as “needs review” rather than a definite failure. Our report lists it under the things a person should check.",
    ],
    who: [
      "Screen-reader users may hear only part of the label, or the hint instead of the label. Voice-control users may not know which words will activate the field.",
    ],
    find: [
      "Run the checker; each case lists the field and all the labels that point at it.",
      "Search the page source for the field’s `id` and count the `<label for=\"…\">` that use it.",
      "Common causes: a second label used for an error message or a hint, and forms built by copying and pasting a field without changing its ids.",
    ],
    steps: [
      "Keep one `<label>` with the field’s name.",
      "Turn the other text into a hint or error message in a `<p>` or `<span>` with its own id, and connect it with `aria-describedby` on the field.",
      "If two fields share an id by mistake, give each field a unique id and update its label.",
    ],
    examples: [
      {
        label: "Label plus a hint",
        before: '<label for="pw">Password</label>\n<input id="pw" type="password">\n<label for="pw">At least 12 characters</label>',
        after: '<label for="pw">Password</label>\n<input id="pw" type="password" aria-describedby="pw-hint">\n<p id="pw-hint">At least 12 characters</p>',
      },
    ],
    related: ["label", "duplicate-id-aria"],
  },

  "label-content-name-mismatch": {
    title: "Visible Text Labels Do Not Match Accessible Names: Fix",
    description:
      "What “Elements with visible text labels do not have matching accessible names” means for voice control, and how to fix the aria-label.",
    h1: "Elements with visible text labels do not have matching accessible names",
    lighthouse: "Elements with visible text labels do not have matching accessible names.",
    meaning: [
      "A button or link can have two names: the text you see, and an accessible name set with `aria-label` or `aria-labelledby`, which replaces the visible text for assistive technology. This message means the accessible name doesn’t contain the visible text. For example, a button showing “Send” has `aria-label=\"Submit form\"`.",
      "WCAG 2.5.3 Label in Name asks that the visible words are part of the accessible name, ideally at the start. axe checks controls that have both visible text and an `aria-label` or `aria-labelledby`, and compares the words, ignoring case and punctuation.",
    ],
    who: [
      "Voice-control users (Dragon, Voice Control on Mac and iPhone, Voice Access on Android) press buttons by saying what they see: “click Send”. If the button’s name is “Submit form”, nothing happens. Screen-reader users who can partly see the screen also get confused when the spoken name doesn’t match the words in front of them.",
    ],
    find: [
      "Run the checker: each case shows the visible text and the accessible name.",
      "Search for `aria-label` on elements that already have text inside. Often the aria-label was added for SEO or by a component library default.",
    ],
    steps: [
      "Usually the best fix is to remove the `aria-label`, so the visible text becomes the name.",
      "If you need extra context for screen readers, start the `aria-label` with the visible words and add to the end: visible “Read more”, aria-label “Read more about pricing”.",
      "Or keep the visible text as the name and give the extra context with `aria-describedby`.",
    ],
    examples: [
      {
        label: "Button with a different aria-label",
        before: '<button aria-label="Submit form">Send</button>',
        after: "<button>Send</button>",
      },
      {
        label: "Adding context, keeping the visible words first",
        before: '<a href="/pricing" aria-label="Pricing details">Read more</a>',
        after: '<a href="/pricing" aria-label="Read more about pricing">Read more</a>',
      },
    ],
    pitfalls: [
      "Icon-only buttons aren’t covered: with no visible text there is nothing to match. They need an `aria-label` anyway.",
      "For checkboxes, radio buttons and switches, axe marks mismatches as “needs review”, because the visible text may describe the value rather than the control.",
    ],
    related: ["button-name", "link-name", "label"],
  },

  "autocomplete-valid": {
    title: "autocomplete Attributes Are Not Used Correctly: How to Fix",
    description:
      "What “autocomplete attributes are not used correctly” means, which values are valid (email, given-name, tel…), and how to fix it, with examples.",
    h1: "`autocomplete` attributes are not used correctly",
    lighthouse: "`autocomplete` attributes are not used correctly",
    meaning: [
      "The `autocomplete` attribute tells the browser what kind of information a field wants: an email address, a first name, a postcode. The browser can then fill it in, and assistive tools can add a familiar icon to it. It only works with the exact values listed in the HTML standard, such as `email`, `given-name`, `family-name`, `tel`, `street-address`, `postal-code`, `bday` or `new-password`.",
      "This message means a field has an `autocomplete` value that isn’t one of those: a typo (`emial`), a made-up word (`nope`, `name-first`), or several values in the wrong order. `on` and `off` are allowed, as are the optional prefixes (`section-…`, `shipping`, `billing`, `home`, `work`, `mobile`).",
      "WCAG 1.3.5 Identify Input Purpose (Level AA, added in WCAG 2.1) asks for the correct value on fields that collect information about the user.",
    ],
    who: [
      "People with memory difficulties, dyslexia or motor impairments rely on the browser filling in their details instead of typing them. An invalid value switches that off, and they have to type their address on every form.",
    ],
    find: [
      "Run the checker: each field with an invalid value is listed with the value it has.",
      "Search the page source for `autocomplete=` and compare each value with the list in the HTML standard.",
      "Some sites set nonsense values on purpose to stop browsers suggesting old data. That breaks this rule; use `off` instead.",
    ],
    steps: [
      "For each field that asks about the user, set the matching standard value: `name`, `given-name`, `family-name`, `email`, `tel`, `organization`, `street-address`, `address-line1`, `postal-code`, `country-name`, `cc-number`, and so on.",
      "For a new password field use `new-password`; for a login use `current-password` and `username`.",
      "If you really need to stop suggestions on a field, use `autocomplete=\"off\"`, not an invented value.",
      "Put prefixes in the right order: section, then `shipping` or `billing`, then the field’s value (`shipping postal-code`).",
    ],
    examples: [
      {
        label: "Made-up values",
        before: '<input name="fname" autocomplete="firstname">\n<input name="mail" autocomplete="nope">',
        after: '<input name="fname" autocomplete="given-name">\n<input name="mail" autocomplete="email">',
      },
    ],
    pitfalls: [
      "Fields that are read-only or disabled aren’t checked.",
      "Passing the check only means the value is a real one. A person still needs to check that it matches the field (`email` on the email field, not on the phone field).",
    ],
    related: ["label"],
  },

  "aria-input-field-name": {
    title: "ARIA Input Fields Do Not Have Accessible Names: How to Fix",
    description:
      "What “ARIA input fields do not have accessible names” means for custom text boxes, comboboxes and sliders, and how to fix it with aria-labelledby.",
    h1: "ARIA input fields do not have accessible names",
    lighthouse: "ARIA input fields do not have accessible names",
    meaning: [
      "Some sites build their own form controls from `<div>`s and give them ARIA roles: `textbox`, `combobox`, `listbox`, `searchbox`, `slider` or `spinbutton`. These custom controls need a name just like a real input. This message means one of them has no `aria-label`, `aria-labelledby` or `title`.",
      "A `<label for=\"…\">` doesn’t work here: HTML labels only connect to real form elements (`<input>`, `<select>`, `<textarea>`), not to a `<div>` with a role. axe points this out when it finds a label that seems to be meant for the control.",
    ],
    who: [
      "Screen-reader users hear “slider, 50” or “combo box” with no idea what it controls: volume, price range, quantity. Voice-control users can’t name the control to use it.",
    ],
    find: [
      "Run the checker: each unnamed control is listed with its role and a selector.",
      "These controls usually come from a component library: date pickers, range sliders, rich text editors, autocomplete search boxes. Check the component’s documentation for a label property.",
    ],
    steps: [
      "If the control has a visible label, give the label an `id` and put `aria-labelledby=\"that-id\"` on the control.",
      "If there is no visible label, add `aria-label` with a short name.",
      "Better still, use the native element where one exists (`<input type=\"range\">`, `<input type=\"search\">`, `<select>`). It has a name, keyboard support and states built in.",
    ],
    examples: [
      {
        label: "Custom slider",
        before: '<span>Price</span>\n<div role="slider" tabindex="0"\n     aria-valuemin="0" aria-valuemax="500" aria-valuenow="200"></div>',
        after: '<span id="price-label">Price</span>\n<div role="slider" tabindex="0" aria-labelledby="price-label"\n     aria-valuemin="0" aria-valuemax="500" aria-valuenow="200"></div>',
      },
    ],
    pitfalls: [
      "A combobox that wraps a real `<input>` isn’t checked here; the input inside is checked by the form label rule instead.",
      "`aria-labelledby` must point at an id that exists on the page, or the name is still empty.",
    ],
    related: ["label", "aria-toggle-field-name", "aria-command-name", "aria-required-attr"],
  },

  "aria-command-name": {
    title: "button, link and menuitem Have No Accessible Names: Fix",
    description:
      "What “button, link, and menuitem elements do not have accessible names” means for ARIA roles, who it affects, and how to fix it.",
    h1: "`button`, `link`, and `menuitem` elements do not have accessible names",
    lighthouse: "`button`, `link`, and `menuitem` elements do not have accessible names.",
    meaning: [
      "This rule is about elements given a role with ARIA: `role=\"button\"`, `role=\"link\"` or `role=\"menuitem\"`, usually on a `<div>` or `<span>`. (Real `<button>` and `<a>` elements are covered by their own rules.) Like any button or link, these need a name. This message means one has no text inside and no `aria-label`, `aria-labelledby` or `title`.",
      "Icon-only controls are the usual cause: a `<div role=\"button\">` holding only an SVG or an icon font.",
    ],
    who: [
      "Screen-reader users hear “button” or “menu item” and have no idea what it does. Voice-control users can’t say its name to press it.",
    ],
    find: [
      "Run the checker, or search the page source for `role=\"button\"`, `role=\"link\"` and `role=\"menuitem\"`.",
      "Menus, toolbars, carousels and chat widgets are common places for these.",
    ],
    steps: [
      "Put visible text inside the element, or add an `aria-label` that says what it does.",
      "Hide decorative icons inside it with `aria-hidden=\"true\"`.",
      "Consider switching to a real `<button>` or `<a href>`. A `<div role=\"button\">` also needs `tabindex=\"0\"` and Enter and Space key handling, which a `<button>` gives you for free.",
    ],
    examples: [
      {
        label: "Icon button built from a div",
        before: '<div role="button" tabindex="0" class="icon-menu"></div>',
        after: '<button type="button" aria-label="Open menu">\n  <span class="icon-menu" aria-hidden="true"></span>\n</button>',
      },
    ],
    pitfalls: [
      "Adding a name fixes this rule, but a `<div role=\"button\">` without keyboard handling still fails keyboard users. Test it with Tab, Enter and Space.",
    ],
    related: ["button-name", "link-name", "aria-toggle-field-name", "nested-interactive"],
  },

  "aria-toggle-field-name": {
    title: "ARIA Toggle Fields Do Not Have Accessible Names: Fix",
    description:
      "What “ARIA toggle fields do not have accessible names” means for custom checkboxes, switches, radios and options, and how to fix it.",
    h1: "ARIA toggle fields do not have accessible names",
    lighthouse: "ARIA toggle fields do not have accessible names",
    meaning: [
      "A toggle field is anything that can be switched on and off or chosen from a set. When it is built with ARIA instead of a real `<input>`, it has one of these roles: `checkbox`, `switch`, `radio`, `menuitemcheckbox`, `menuitemradio` or `option`. This message means one of them has no name: no text inside it and no `aria-label`, `aria-labelledby` or `title`.",
      "As with other custom controls, a `<label for=\"…\">` doesn’t name it. HTML labels only work with real form elements.",
    ],
    who: [
      "Screen-reader users hear “switch, off” or “checkbox, not checked” without knowing what it turns on or agrees to. That matters a lot for consent and settings toggles. Voice-control users can’t name it to click it.",
    ],
    find: [
      "Run the checker, or search the source for `role=\"switch\"`, `role=\"checkbox\"`, `role=\"radio\"` and `role=\"option\"`.",
      "Cookie consent banners, settings pages and custom dropdown lists are frequent sources.",
    ],
    steps: [
      "If the visible label is inside the element, the element already has a name; check that the text isn’t hidden with `aria-hidden`.",
      "If the visible label is next to it, give the label an `id` and point `aria-labelledby` at it.",
      "If there is no visible label, add `aria-label`.",
      "Where you can, use a real `<input type=\"checkbox\">` or radio button with a `<label>`: it’s named, focusable and announced correctly without extra code.",
    ],
    examples: [
      {
        label: "Custom switch",
        before: '<div role="switch" aria-checked="false" tabindex="0"></div>\n<span>Dark mode</span>',
        after: '<div role="switch" aria-checked="false" tabindex="0"\n     aria-labelledby="dark-label"></div>\n<span id="dark-label">Dark mode</span>',
      },
    ],
    related: ["aria-input-field-name", "aria-required-attr", "label", "aria-command-name"],
  },

  "summary-name": {
    title: "Summary Elements Must Have Discernible Text: How to Fix",
    description:
      "Why the <summary> of a <details> section needs text, who is affected when it is empty, and how to fix it, with a before/after example.",
    h1: "Summary elements must have discernible text",
    meaning: [
      "The `<details>` element makes a section that opens and closes; its `<summary>` is the clickable line that does the opening. The browser treats that summary as a button, so it needs a name. This message means a summary has no text, no `aria-label`, no `aria-labelledby` and no `title`.",
      "It usually happens when the summary holds only an icon (a plus sign or chevron drawn with SVG or CSS). axe only checks the first `<summary>` directly inside a `<details>`, because that is the one the browser makes interactive.",
    ],
    who: [
      "Screen-reader users hear “collapsed, button” or “disclosure triangle” without knowing what will open. On an FAQ page with many of these, every one sounds the same.",
    ],
    find: [
      "Run the checker, or search the source for `<summary`.",
      "FAQ sections, “show more” areas and mobile menus often use `<details>`.",
    ],
    steps: [
      "Put words inside the `<summary>` that say what the section holds (the question, for an FAQ).",
      "If the design shows only an icon, add `aria-label` to the summary and `aria-hidden=\"true\"` to the icon, but visible text is better for everyone.",
    ],
    examples: [
      {
        label: "Icon-only summary",
        before: '<details>\n  <summary><svg>…</svg></summary>\n  <p>Delivery takes 3 to 5 days.</p>\n</details>',
        after: '<details>\n  <summary>How long does delivery take?</summary>\n  <p>Delivery takes 3 to 5 days.</p>\n</details>',
      },
    ],
    related: ["button-name", "empty-heading"],
  },
};
