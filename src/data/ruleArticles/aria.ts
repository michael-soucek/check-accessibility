// Fix guide articles: ARIA attributes, roles and names, nested controls, duplicate ids.
// Behaviour checked against axe-core 4.14.0 (its rule code and ARIA data) and
// WAI-ARIA 1.2; every before/after example was run through axe in Chrome.
import type { RuleArticle } from "./types";

export const ARTICLES_ARIA: Record<string, RuleArticle> = {
  "aria-allowed-attr": {
    title: "[aria-*] Attributes Do Not Match Their Roles: How to Fix",
    description:
      "What “[aria-*] attributes do not match their roles” means: an ARIA attribute on an element whose role can’t use it. How to find it and fix it.",
    h1: "`[aria-*]` attributes do not match their roles",
    lighthouse: "`[aria-*]` attributes do not match their roles",
    meaning: [
      "Every element has a role, either built in (a `<button>` is a button, an `<a href>` is a link) or set with the `role` attribute. Each role supports a fixed set of ARIA attributes. This message means an element carries an `aria-` attribute that its role doesn’t support, such as `aria-checked` on a plain button or `aria-selected` on a link.",
      "Browsers don’t pass an unsupported attribute on to screen readers in a reliable way. Some ignore it, some expose it anyway, so the state you meant to show (checked, selected, expanded) is announced on one setup and silent on another.",
      "The same rule also flags ARIA attributes that were removed from the standard (`aria-grabbed` and `aria-dropeffect`, from old drag-and-drop code). axe marks those as needing review rather than as a certain failure.",
    ],
    who: [
      "Screen-reader users rely on these attributes to know the state of a control: whether a toggle is on, which tab is selected, whether a menu is open. When the attribute is on the wrong kind of element, they may hear nothing, or hear a state that doesn’t match what is on screen.",
    ],
    find: [
      "Run the checker on the page: the report names the element and the attribute that isn’t allowed.",
      "In Chrome DevTools, inspect the element and open the Accessibility pane. Compare its Role with the attribute: the WAI-ARIA specification lists, for each role, the attributes it supports.",
      "Look for state attributes copied between components: `aria-checked`, `aria-selected`, `aria-pressed` and `aria-expanded` each belong to particular roles.",
    ],
    steps: [
      "Work out what the element really is and what state you are trying to show.",
      "Use the attribute that belongs to that role. A toggle button uses `aria-pressed`, not `aria-checked`. The current page in a menu of links uses `aria-current=\"page\"`, not `aria-selected`.",
      "If the attribute is right but the role is wrong, change the role (or the element). For example, something that really is a checkbox should be an `<input type=\"checkbox\">` or have `role=\"checkbox\"`.",
      "If the attribute does nothing useful, remove it.",
      "Run the check again.",
    ],
    examples: [
      {
        label: "A toggle button",
        before: '<button aria-checked="true">Bold</button>',
        after: '<button aria-pressed="true">Bold</button>',
      },
      {
        label: "The current page in a navigation menu",
        before: '<a href="/pricing" aria-selected="true">Pricing</a>',
        after: '<a href="/pricing" aria-current="page">Pricing</a>',
      },
    ],
    pitfalls: [
      "Global attributes such as `aria-label`, `aria-describedby` and `aria-hidden` are allowed on almost every role, so this rule is usually about state attributes, not labels.",
      "Changing the role to make an attribute “allowed” only helps if the new role is true. A link that behaves like a link should stay a link.",
      "`aria-required=\"false\"` is ignored by this rule, since it changes nothing.",
    ],
    related: ["aria-prohibited-attr", "aria-conditional-attr", "aria-valid-attr-value", "aria-required-attr"],
  },

  "aria-required-attr": {
    title: "[role]s Do Not Have All Required [aria-*] Attributes: Fix",
    description:
      "Some ARIA roles need an attribute to work, such as aria-checked on a checkbox. What the message means, which roles need what, and how to fix it.",
    h1: "`[role]`s do not have all required `[aria-*]` attributes",
    lighthouse: "`[role]`s do not have all required `[aria-*]` attributes",
    meaning: [
      "When you give an element a widget role with the `role` attribute, some roles need one more attribute to make sense. A checkbox has to say whether it is checked, a slider has to say its current value. This message means an element has such a role but the attribute that goes with it is missing.",
      "The ones axe checks: `checkbox`, `radio`, `switch`, `menuitemcheckbox` and `menuitemradio` need `aria-checked`. `slider`, `scrollbar`, `meter` and a focusable `separator` need `aria-valuenow`. `heading` needs `aria-level`. An open `combobox` (`aria-expanded=\"true\"`) needs `aria-controls` pointing at its list.",
    ],
    who: [
      "Screen-reader users hear the role (“checkbox”, “slider”) but not the state or value, so they can’t tell whether the box is ticked or where the slider is. Voice-control and switch users who depend on the same information are affected too.",
    ],
    find: [
      "Run the checker on the page: the report lists each element and the attribute it is missing.",
      "Search your code for `role=\"checkbox\"`, `role=\"switch\"`, `role=\"slider\"` and `role=\"heading\"`: these custom controls are the usual cause.",
      "In Chrome DevTools, the Accessibility pane shows the role and its states. A custom checkbox with no “Checked” entry is the giveaway.",
    ],
    steps: [
      "First ask whether a native element would do. `<input type=\"checkbox\">`, `<input type=\"range\">` and `<h2>` come with their state built in and need no ARIA at all.",
      "If you keep the custom role, add the required attribute with its current value: `aria-checked=\"false\"`, `aria-valuenow=\"40\"`, `aria-level=\"2\"`.",
      "Update the attribute with JavaScript every time the state changes. A checkbox that always says “not checked” is as wrong as one that says nothing.",
      "Make sure the control can also be used with the keyboard (it needs `tabindex=\"0\"` and key handling), which ARIA doesn’t add for you.",
    ],
    examples: [
      {
        label: "A custom checkbox",
        before: '<div role="checkbox" tabindex="0">Subscribe</div>',
        after: '<div role="checkbox" aria-checked="false" tabindex="0">Subscribe</div>\n\n<!-- Simpler: a native checkbox -->\n<label><input type="checkbox"> Subscribe</label>',
      },
      {
        label: "A heading made with ARIA",
        before: '<div role="heading">Opening hours</div>',
        after: '<div role="heading" aria-level="2">Opening hours</div>\n\n<!-- Simpler -->\n<h2>Opening hours</h2>',
      },
    ],
    pitfalls: [
      "A `slider` with a meaningful `aria-valuetext` (“Medium”) still passes axe without `aria-valuenow`, but give it both: `aria-valuenow` is what assistive technology uses to step the value.",
      "A closed combobox (`aria-expanded=\"false\"`) doesn’t need `aria-controls`; axe only asks for it once the list is open.",
      "Native elements already have these states. Don’t add `role=\"checkbox\"` to an `<input type=\"checkbox\">`.",
    ],
    related: ["aria-valid-attr-value", "aria-allowed-attr", "aria-toggle-field-name", "aria-conditional-attr"],
  },

  "aria-valid-attr-value": {
    title: "[aria-*] Attributes Do Not Have Valid Values: How to Fix",
    description:
      "What “[aria-*] attributes do not have valid values” means: a typo’d value or an id that doesn’t exist. How to find the attribute and fix it, with examples.",
    h1: "`[aria-*]` attributes do not have valid values",
    lighthouse: "`[aria-*]` attributes do not have valid values",
    meaning: [
      "Each ARIA attribute accepts only certain values. `aria-expanded` takes `true` or `false`; `aria-haspopup` takes `true`, `false`, `menu`, `listbox`, `tree`, `grid` or `dialog`; `aria-controls` takes the id of another element on the page. This message means an attribute has a value outside its list, or points at an id that doesn’t exist.",
      "A value that isn’t allowed is treated as if it weren’t there, or as the default. `aria-expanded=\"yes\"` doesn’t mean “expanded”; to a screen reader it means nothing.",
    ],
    who: [
      "Screen-reader users get the wrong state (a menu announced as collapsed when it is open) or miss a relationship (an error message that is never read because its id is wrong). People using other assistive technology that reads the same information are affected the same way.",
    ],
    find: [
      "Run the checker on the page: the report names the attribute and the bad value.",
      "Look for words where the standard wants `true`/`false` (`yes`, `no`, `on`, `1`), and for `aria-controls`, `aria-describedby`, `aria-labelledby` or `aria-errormessage` values that don’t match any `id` on the page.",
      "ids often break when a template renders a component twice, or when an id is generated on the server and again, differently, in the browser.",
    ],
    steps: [
      "For true/false attributes, use exactly `\"true\"` or `\"false\"`.",
      "For token attributes, use one of the listed values. If none fits (for example `aria-haspopup` for a popup that is just a box of text), you probably don’t need the attribute.",
      "For id references, make sure the target element exists, is on the same page, and has exactly that `id` (ids are case-sensitive).",
      "If the referenced element is only added later (a menu built when it opens), set the attribute at that moment, or keep `aria-expanded=\"false\"` until the target exists.",
      "Run the check again.",
    ],
    examples: [
      {
        label: "A menu button",
        before: '<button aria-expanded="yes" aria-controls="main-menu">Menu</button>\n<ul id="mainmenu">…</ul>',
        after: '<button aria-expanded="true" aria-controls="main-menu">Menu</button>\n<ul id="main-menu">…</ul>',
      },
    ],
    pitfalls: [
      "An `aria-labelledby` or `aria-describedby` that points at a missing id is reported for review rather than as a definite failure, because the page may still have another label. Fix it anyway: the label or hint is lost.",
      "`aria-errormessage` only counts when the field also has `aria-invalid=\"true\"`, and should point at one element that is visible when the error is shown.",
      "`aria-level` above 6 is flagged for review: most screen readers only know heading levels 1 to 6.",
    ],
    related: ["aria-valid-attr", "aria-allowed-attr", "aria-required-attr", "duplicate-id-aria"],
  },

  "aria-valid-attr": {
    title: "[aria-*] Attributes Are Not Valid or Misspelled: How to Fix",
    description:
      "An attribute starts with aria- but isn’t a real ARIA attribute, usually a typo like aria-labeledby. What the message means and how to fix it.",
    h1: "`[aria-*]` attributes are not valid or misspelled",
    lighthouse: "`[aria-*]` attributes are not valid or misspelled",
    meaning: [
      "ARIA has a fixed list of attribute names. This message means an element has an attribute that starts with `aria-` but isn’t on that list. Browsers ignore it completely, so whatever it was meant to do doesn’t happen.",
      "It is nearly always a spelling mistake. The classic one is `aria-labeledby` (American spelling) instead of the standard’s `aria-labelledby` with two Ls. Others are invented names that look plausible, such as `aria-text`, `aria-name` or `aria-role`.",
    ],
    who: [
      "Whoever the attribute was for gets nothing: a field that was meant to be labelled is announced without a name, a description is never read. Screen-reader users are the ones who notice.",
    ],
    find: [
      "Run the checker on the page: the report shows the attribute name it doesn’t recognise.",
      "Search your code for `aria-labeledby`, and for any `aria-` attribute you can’t find in the WAI-ARIA list of states and properties.",
    ],
    steps: [
      "Fix the spelling: `aria-labelledby`, `aria-describedby`, `aria-activedescendant`, `aria-autocomplete`.",
      "If the attribute was invented (there is no `aria-text` or `aria-name`), use the real one for what you meant, usually `aria-label`, or remove it.",
      "If you need to store your own data on an element, use a `data-` attribute instead of making up an `aria-` one.",
      "Run the check again, then check that the element now has the name or description you intended.",
    ],
    examples: [
      {
        label: "The common misspelling",
        before: '<span id="email-label">Email</span>\n<input type="email" aria-labeledby="email-label">',
        after: '<span id="email-label">Email</span>\n<input type="email" aria-labelledby="email-label">',
      },
    ],
    pitfalls: [
      "Some frameworks pass props straight through as attributes, so an `ariaLabel` prop with the wrong casing can end up as an unknown attribute in the HTML. Check the rendered page, not only the source.",
    ],
    related: ["aria-valid-attr-value", "aria-allowed-attr", "label"],
  },

  "aria-hidden-focus": {
    title: "ARIA Hidden Element Must Not Be Focusable: How to Fix",
    description:
      "Content hidden with aria-hidden=\"true\" contains links or buttons you can still Tab to. What it means, who it affects, and how to fix it with inert.",
    h1: "`[aria-hidden=\"true\"]` elements contain focusable descendents",
    lighthouse: "`[aria-hidden=\"true\"]` elements contain focusable descendents",
    meaning: [
      "`aria-hidden=\"true\"` removes an element and everything inside it from what screen readers see. It doesn’t stop keyboard focus. This message means something hidden this way contains a link, button, form field or other element that the Tab key can still reach.",
      "It typically happens with closed menus, off-screen slides in a carousel, a copy of the navigation for mobile, or the page behind an open dialog: the content is hidden from screen readers but still in the tab order.",
    ],
    who: [
      "Keyboard users who also use a screen reader land on something that is announced as nothing, or as a stray word, with no idea where they are. Sighted keyboard users may see the focus vanish into content that is off screen.",
    ],
    find: [
      "Run the checker on the page: the report points at the hidden container and the focusable elements inside it.",
      "Press Tab through the page with a screen reader running (or watch the focus outline). Any stop where nothing visible is focused, or nothing is announced, is a suspect.",
      "Search your code for `aria-hidden=\"true\"` on elements that contain `<a href>`, `<button>`, `<input>` or `tabindex=\"0\"`.",
    ],
    steps: [
      "If the content shouldn’t be used at all right now (a closed menu, a hidden slide, the page behind a modal), add the `inert` attribute. It removes the content from the tab order and from screen readers in one step, and you can drop `aria-hidden`.",
      "If the content is hidden visually too, `hidden` or CSS `display: none` hides it from everyone and from the keyboard.",
      "If the content is meant to be seen and used, remove `aria-hidden`: it shouldn’t be hidden from screen readers.",
      "Only if neither fits, take each control inside out of the tab order with `tabindex=\"-1\"`, and remember to restore it when the content becomes active.",
    ],
    examples: [
      {
        label: "A carousel slide that isn’t showing",
        before: '<div class="slide" aria-hidden="true">\n  <a href="/offer">See the offer</a>\n</div>',
        after: '<div class="slide" inert>\n  <a href="/offer">See the offer</a>\n</div>',
      },
    ],
    pitfalls: [
      "`aria-hidden` on an icon inside a button is fine and recommended: the icon itself isn’t focusable, the button is outside the hidden part.",
      "Disabled form controls and elements with `tabindex=\"-1\"` inside a hidden area don’t fail this rule, because they can’t be tabbed to.",
      "Never put `aria-hidden=\"true\"` on an element that has focus or can get it, such as the button itself. That makes the button silent.",
    ],
    related: ["aria-hidden-body", "nested-interactive", "tabindex", "scrollable-region-focusable"],
  },

  "aria-hidden-body": {
    title: "[aria-hidden=\"true\"] Is Present on the Document <body>: Fix",
    description:
      "aria-hidden=\"true\" on the body hides the whole page from screen readers. Why it happens (often a modal script) and how to fix it.",
    h1: "`[aria-hidden=\"true\"]` is present on the document `<body>`",
    lighthouse: "`[aria-hidden=\"true\"]` is present on the document `<body>`",
    meaning: [
      "`aria-hidden=\"true\"` hides an element and everything inside it from screen readers. Put on the `<body>`, it hides the entire page. A screen reader then has nothing to read, even though the page looks normal.",
      "This is rarely written on purpose. It usually comes from a script for dialogs, menus or cookie banners that hides “the rest of the page” while something is open, and either aims at the `<body>` (which also contains the dialog) or never removes the attribute when the dialog closes.",
    ],
    who: [
      "Blind and low-vision people using a screen reader. Depending on the screen reader and browser, the page is silent, or reads in a confused way, while sighted people see nothing wrong. It can make a whole site unusable for them.",
    ],
    find: [
      "Run the checker on the page: this rule reports the `<body>` element.",
      "In Chrome DevTools, inspect the `<body>` tag and look for `aria-hidden`. If it appears only after you open and close a dialog or menu, that script is the cause.",
      "Search your code and third-party widgets (chat, consent banners, pop-up builders) for code that sets `aria-hidden` on `document.body`.",
    ],
    steps: [
      "Remove `aria-hidden` from the `<body>`.",
      "To hide the page behind an open dialog, use the native `<dialog>` element opened with `showModal()`: the browser makes everything else inert for you.",
      "If you can’t use `<dialog>`, put the dialog outside your main page wrapper and set `inert` (or `aria-hidden=\"true\"`) on that wrapper only, never on the `<body>`, and remove it when the dialog closes.",
      "If a third-party script does it, update or configure it, or report it to the vendor.",
    ],
    examples: [
      {
        label: "Hiding the page behind a dialog",
        before: '<body aria-hidden="true">\n  <div class="page">…</div>\n  <div role="dialog" aria-label="Newsletter">…</div>\n</body>',
        after: '<body>\n  <div class="page" inert>…</div>\n  <div role="dialog" aria-label="Newsletter">…</div>\n</body>',
      },
    ],
    pitfalls: [
      "Checking the page once isn’t enough when the attribute is added by a script: open and close each dialog, then check again.",
    ],
    related: ["aria-hidden-focus", "aria-dialog-name", "landmark-one-main"],
  },

  "aria-required-children": {
    title: "Certain ARIA Roles Must Contain Particular Children: Fix",
    description:
      "Why axe says certain ARIA roles must contain particular children: which roles need which child roles (list, menu, tablist, listbox, grid) and how to fix it.",
    h1: "Certain ARIA roles must contain particular children",
    lighthouse:
      "Elements with an ARIA `[role]` that require children to contain a specific `[role]` are missing some or all of those required children.",
    meaning: [
      "Some ARIA roles describe a container that only makes sense with the right items inside it. A list is made of list items, a tab list of tabs, a menu of menu items. When you give an element one of these container roles, the elements inside it need the matching child roles. This message means a container has the role but its children don’t have the roles it needs, or it contains something that isn’t allowed there.",
      "The pairs axe checks (from WAI-ARIA 1.2): `list` needs `listitem`. `listbox` needs `option` (optionally inside `group`). `menu` and `menubar` need `menuitem`, `menuitemcheckbox` or `menuitemradio` (optionally inside `group`, with `separator` allowed). `tablist` needs `tab`. `tree` needs `treeitem` (optionally inside `group`). `grid`, `table` and `treegrid` need `row` (optionally inside `rowgroup`), and a `row` needs `cell`, `gridcell`, `columnheader` or `rowheader`. `feed` needs `article`.",
      "Plain elements with no role and nothing focusable, such as a wrapping `<div>`, are looked through, so `<div role=\"list\"><div><div role=\"listitem\">` is fine. A focusable element or one with its own role sitting directly in the container is not: a link or a button straight inside `role=\"menu\"` or `role=\"tablist\"` fails, because it isn’t a menu item or a tab.",
    ],
    who: [
      "Screen readers use these roles to say “list, 5 items”, “tab 2 of 4” or “menu, 6 items”, and to offer shortcuts for moving between items. When the children are missing or wrong, screen-reader users hear a container with nothing in it, wrong counts, or items they can’t reach with the expected keys.",
    ],
    find: [
      "Run the checker on the page: the report shows the container and lists the child roles it expected, or the children that aren’t allowed.",
      "In Chrome DevTools, open the Accessibility pane and expand the accessibility tree under the container. Each item should show the expected role (listitem, tab, option, menuitem…).",
      "Search your code for `role=\"menu\"`, `role=\"tablist\"`, `role=\"listbox\"`, `role=\"list\"` and `role=\"grid\"`. Navigation bars marked as `role=\"menu\"` with ordinary links inside are the most common cause.",
    ],
    steps: [
      "Ask whether you need the container role at all. A site’s navigation is a list of links, not an application menu: remove `role=\"menu\"`/`role=\"menubar\"` and use `<nav>` with a `<ul>` of links. Native `<ul>`, `<ol>`, `<table>` and `<select>` already have the right parent and child roles.",
      "If the role is right, give every item the matching child role: `role=\"tab\"` on each tab, `role=\"option\"` on each listbox option, `role=\"menuitem\"` on each menu item.",
      "When an extra element sits between container and item (an `<li>` around a menu item), give that element `role=\"none\"` so it is looked through.",
      "Remove or move anything else that sits directly inside the container (a close button in a tablist, a heading inside a listbox).",
      "Real widgets such as tabs, menus and listboxes also need keyboard support (arrow keys) and state attributes. The ARIA Authoring Practices Guide has a pattern for each.",
    ],
    examples: [
      {
        label: "A tab list made of buttons",
        before: '<div role="tablist">\n  <button>Details</button>\n  <button>Reviews</button>\n</div>',
        after:
          '<div role="tablist" aria-label="Product information">\n  <button role="tab" aria-selected="true">Details</button>\n  <button role="tab" aria-selected="false" tabindex="-1">Reviews</button>\n</div>',
      },
      {
        label: "A menu with links in list items",
        before: '<ul role="menu">\n  <li><a href="/account">Account</a></li>\n</ul>',
        after: '<ul role="menu">\n  <li role="none"><a role="menuitem" href="/account">Account</a></li>\n</ul>\n\n<!-- For site navigation, no ARIA roles at all -->\n<nav aria-label="Main"><ul><li><a href="/account">Account</a></li></ul></nav>',
      },
    ],
    pitfalls: [
      "An empty container (a listbox before its options load) is reported for review, not as a failure. If it fills in later, set `aria-busy=\"true\"` while it loads.",
      "Not every grouping role needs children: `radiogroup` and `group` have no required children in ARIA 1.2, so this rule doesn’t check them.",
      "The rule only checks roles you set with `role`. A native `<ul>` with `<div>`s inside is a different rule (“Lists do not contain only `<li>` elements”).",
      "Adding child roles without the keyboard behaviour that goes with them makes things worse: a screen reader announces a “menu” and its users press arrow keys that do nothing.",
    ],
    related: ["aria-required-parent", "list", "listitem", "aria-allowed-role", "nested-interactive"],
  },

  "aria-required-parent": {
    title: "[role]s Not Contained by Their Required Parent: How to Fix",
    description:
      "Some ARIA roles only work inside a parent role: a tab in a tablist, an option in a listbox. What the message means and how to fix it.",
    h1: "`[role]`s are not contained by their required parent element",
    lighthouse: "`[role]`s are not contained by their required parent element",
    meaning: [
      "This is the other half of the rule about required children. Some ARIA roles describe an item that only makes sense inside a particular container. This message means an element has one of those item roles, but isn’t inside the container it needs.",
      "The pairs axe checks (WAI-ARIA 1.2): `listitem` must be in a `list`. `option` must be in a `listbox` (or a `group` in one). `menuitem`, `menuitemcheckbox` and `menuitemradio` must be in a `menu`, `menubar` or `group`. `tab` must be in a `tablist`. `treeitem` must be in a `tree` or `group`. `row` must be in a `grid`, `table`, `treegrid` or `rowgroup`; `cell`, `gridcell`, `columnheader` and `rowheader` must be in a `row`.",
    ],
    who: [
      "Screen readers announce items in relation to their container (“tab 2 of 3”, “option, 4 of 10”). Without the parent, screen-reader users hear an item out of context, with no count and no way to move between its siblings.",
    ],
    find: [
      "Run the checker on the page: the report shows the item and which parent roles it needs.",
      "In Chrome DevTools, inspect the item, open the Accessibility pane, and walk up the accessibility tree to see what it sits in.",
      "Common causes: a `role=\"tab\"` button whose wrapper lost its `role=\"tablist\"` in a redesign, `role=\"menuitem\"` used on ordinary links, or `role=\"listitem\"` with no list around it.",
    ],
    steps: [
      "Add the parent role to the element that wraps the items, such as `role=\"tablist\"` around the tabs.",
      "Elements in between with no role are fine; they are looked through. One with a role of its own in between breaks the chain: give it `role=\"none\"` or remove its role.",
      "If the item role was a mistake (a link given `role=\"menuitem\"` because it looked like a menu), remove the role and use a plain element instead.",
      "Run the check again.",
    ],
    examples: [
      {
        label: "Tabs without a tab list",
        before: '<div class="tabs">\n  <button role="tab" aria-selected="true">Details</button>\n  <button role="tab" aria-selected="false">Reviews</button>\n</div>',
        after:
          '<div class="tabs" role="tablist" aria-label="Product information">\n  <button role="tab" aria-selected="true">Details</button>\n  <button role="tab" aria-selected="false" tabindex="-1">Reviews</button>\n</div>',
      },
    ],
    pitfalls: [
      "A native `<li>` outside a list is a separate rule (“List items are not contained within `<ul>`, `<ol>`…”); this one is about roles set with `role`.",
      "`aria-owns` can make an element a child of a container elsewhere in the code. It works, but it is fragile; moving the element is simpler.",
    ],
    related: ["aria-required-children", "listitem", "list", "aria-roles"],
  },

  "aria-roles": {
    title: "[role] Values Are Not Valid: How to Fix ARIA Roles",
    description:
      "A role attribute uses a name that isn’t a real ARIA role, often a typo or an abstract role. What the message means and how to fix it.",
    h1: "`[role]` values are not valid",
    lighthouse: "`[role]` values are not valid",
    meaning: [
      "The `role` attribute tells assistive technology what an element is, and it only accepts names from the ARIA standard, such as `button`, `dialog`, `tab` or `navigation`. This message means an element’s role isn’t one of them, so browsers ignore it and the element is treated as whatever it would be without it.",
      "Typical causes are typos (`role=\"buton\"`), invented names (`role=\"btn\"`, `role=\"nav\"`, `role=\"popup\"`), and “abstract” roles. The standard uses abstract roles like `widget`, `landmark`, `input`, `section`, `structure`, `command`, `range` and `window` to organise itself; they are not meant for web pages, and axe flags them too.",
    ],
    who: [
      "Screen-reader users don’t get the role you intended. A `<div role=\"btn\">` is announced as plain text, not a button, so people don’t know it can be pressed.",
    ],
    find: [
      "Run the checker on the page: the report shows the role value it didn’t recognise.",
      "Search your code for `role=` and compare each value against the WAI-ARIA list of roles.",
    ],
    steps: [
      "Correct the spelling, or replace the invented name with the real one: `role=\"button\"`, `role=\"navigation\"`, `role=\"dialog\"`.",
      "Better still, use the native element: `<button>`, `<nav>`, `<dialog>`. Then you don’t need a role at all.",
      "Replace abstract roles with a concrete one that describes the element, or remove them.",
      "If the element is just for layout, remove the role. Don’t add `role=\"layout\"` or similar: there is no such role.",
    ],
    examples: [
      {
        label: "An invented role on a clickable div",
        before: '<div role="btn" onclick="save()">Save</div>',
        after: '<button type="button" onclick="save()">Save</button>',
      },
    ],
    pitfalls: [
      "The role attribute can list several roles as fallbacks (`role=\"switch checkbox\"`); browsers use the first one they know. axe only fails it when none of them are valid.",
      "Roles are lowercase in the standard. Write them that way.",
    ],
    related: ["aria-deprecated-role", "aria-allowed-role", "aria-required-attr", "button-name"],
  },

  "aria-prohibited-attr": {
    title: "Elements Use Prohibited ARIA Attributes: How to Fix",
    description:
      "aria-label on a plain div, span or paragraph isn’t allowed and is often ignored. What “Elements use prohibited ARIA attributes” means and how to fix it.",
    h1: "Elements use prohibited ARIA attributes",
    lighthouse: "Elements use prohibited ARIA attributes",
    meaning: [
      "A few roles are not allowed to have a name given by `aria-label` or `aria-labelledby`. They include the generic role of a plain `<div>` or `<span>`, text roles such as `paragraph`, `code`, `strong`, `emphasis`, `mark`, `subscript` and `superscript`, and `presentation`/`none`. This message means one of these elements has a label it isn’t allowed to have.",
      "Screen readers handle such labels inconsistently. Many ignore them, so the label you wrote is never heard. Some read the label instead of the text inside, so the content is replaced by something else.",
    ],
    who: [
      "Screen-reader users either miss information you thought you had provided (a chart described only by `aria-label` on a `<div>`) or hear the label instead of the real content.",
    ],
    find: [
      "Run the checker on the page: the report names the element and the attribute.",
      "Search your code for `aria-label` on `<div>`, `<span>` and `<p>` that have no `role`. Labels on icon wrappers, price tags, status text and chart containers are common.",
    ],
    steps: [
      "If the text you put in `aria-label` is extra information, make it real text: visible, or visually hidden with a CSS class so screen readers still read it.",
      "If the element really is something else, give it that role. A chart drawn with CSS is an image: `role=\"img\"` with `aria-label` is allowed and works.",
      "If the element is interactive, use the proper element (`<button>`, `<a href>`), which can carry a label.",
      "If the label duplicates the visible text, remove it.",
    ],
    examples: [
      {
        label: "A chart drawn with CSS",
        before: '<div class="bar-chart" aria-label="Sales rose 20% in 2025"></div>',
        after: '<div class="bar-chart" role="img" aria-label="Sales rose 20% in 2025"></div>',
      },
      {
        label: "Extra words for a price",
        before: '<span aria-label="Price: 5 dollars">$5</span>',
        after: '<span><span class="visually-hidden">Price: </span>$5</span>',
      },
    ],
    pitfalls: [
      "When the element has text inside, axe reports it for review instead of as a failure, since the text is still read by some screen readers. It is still worth fixing.",
      "Adding a random role just to make the label “allowed” changes what the element is. Only use a role that is true.",
    ],
    related: ["aria-allowed-attr", "aria-conditional-attr", "role-img-alt", "aria-roles"],
  },

  "aria-conditional-attr": {
    title: "ARIA Attributes Not Used as Specified for the Role: Fix",
    description:
      "aria-checked that contradicts a real checkbox, or aria-expanded on a plain table row. What this ARIA message means and how to fix it.",
    h1: "ARIA attributes are not used as specified for the element’s role",
    lighthouse: "ARIA attributes are not used as specified for the element's role",
    meaning: [
      "Some ARIA attributes are allowed on a role only in certain situations. This message means an attribute is on the right kind of element, but in a situation where the standard says not to use it.",
      "axe checks two cases. First, a native `<input type=\"checkbox\">` or `<input type=\"radio\">` with an `aria-checked` that disagrees with its real checked state: the browser already knows the state, and the attribute contradicts it. Second, a table row with `aria-expanded`, `aria-level`, `aria-posinset` or `aria-setsize` inside a normal `table` or `grid`: those attributes only make sense on rows of a `treegrid`, where rows can be expanded and nested.",
    ],
    who: [
      "Screen-reader users can hear a checkbox announced as checked while it is unchecked (or the other way round), and press it based on the wrong information. In tables, they may hear expand and level information that doesn’t match anything they can do.",
    ],
    find: [
      "Run the checker on the page: the report says which attribute is the problem and why.",
      "Search for `aria-checked` on `<input>` elements, and for `aria-expanded` or `aria-level` on `<tr>` or `role=\"row\"`.",
    ],
    steps: [
      "On native checkboxes and radio buttons, remove `aria-checked`. Use the `checked` property (and `indeterminate` for a mixed state); the browser reports it correctly.",
      "On table rows, remove the tree attributes. If your rows really expand and collapse into child rows, build the table as a `treegrid` (with its keyboard behaviour) so the attributes are allowed.",
      "If only a button inside the row expands something, put `aria-expanded` on that button instead of on the row.",
    ],
    examples: [
      {
        label: "A native checkbox",
        before: '<input type="checkbox" aria-checked="true" id="terms">\n<label for="terms">I accept the terms</label>',
        after: '<input type="checkbox" checked id="terms">\n<label for="terms">I accept the terms</label>',
      },
      {
        label: "An expandable row in a normal table",
        before: '<table>\n  <tr aria-expanded="false">\n    <td>Order 1042</td>\n    <td><button>Details</button></td>\n  </tr>\n</table>',
        after: '<table>\n  <tr>\n    <td>Order 1042</td>\n    <td><button aria-expanded="false" aria-controls="o1042">Details</button></td>\n  </tr>\n</table>',
      },
    ],
    related: ["aria-allowed-attr", "aria-prohibited-attr", "aria-valid-attr-value", "th-has-data-cells"],
  },

  "aria-allowed-role": {
    title: "Uses ARIA Roles on Incompatible Elements: How to Fix",
    description:
      "A role that conflicts with the HTML element it is on, like a heading made into a button. What the message means and how to fix it.",
    h1: "Uses ARIA roles on incompatible elements",
    lighthouse: "Uses ARIA roles on incompatible elements",
    meaning: [
      "HTML elements come with their own meaning, and the HTML standard lists which ARIA roles each element may take instead. This message means an element has a role that isn’t on its list, for example a heading turned into a button, a text field turned into a button, or an image that has alt text but is marked as decorative.",
      "The role overrides what the element is, but not how it behaves. The browser still treats an `<h2 role=\"button\">` as a heading for some purposes and a button for others, and the result differs between browsers and screen readers.",
    ],
    who: [
      "Screen-reader users can lose the element’s real meaning (a heading that disappears from the list of headings) or get a role whose keyboard behaviour isn’t there. It is a best practice, not a WCAG failure by itself, but it often comes with real problems.",
    ],
    find: [
      "Run the checker with “Also show best-practice suggestions” ticked: the report shows the element and the role that doesn’t fit.",
      "Search your code for `role=` on headings, `<input>`s, `<img>`s with alt text, and `<li>`s.",
    ],
    steps: [
      "Use the element that matches what the thing does. A control that does something is a `<button>`; a heading that opens a section can contain a button: `<h2><button aria-expanded=\"false\">…</button></h2>`.",
      "If the role was added for styling or by habit, remove it.",
      "For images: `role=\"presentation\"` with real alt text contradicts itself. If the image is decorative use `alt=\"\"`; if it carries meaning, keep the alt and drop the role.",
    ],
    examples: [
      {
        label: "A heading that opens a section (accordion)",
        before: '<h2 role="button" tabindex="0">Delivery</h2>',
        after: '<h2><button type="button" aria-expanded="false">Delivery</button></h2>',
      },
      {
        label: "An image marked decorative but with alt text",
        before: '<img src="team.jpg" alt="Our support team" role="presentation">',
        after: '<img src="team.jpg" alt="Our support team">',
      },
    ],
    pitfalls: [
      "Repeating an element’s own role (`<ul role=\"list\">`, `<nav role=\"navigation\">`) is allowed. `role=\"list\"` on a `<ul>` is even a known fix for Safari dropping list semantics when bullets are removed with CSS.",
      "Some overrides are allowed, such as `role=\"button\"` on a link or `role=\"menuitem\"` on a list item. Allowed doesn’t mean it is a good idea; a real `<button>` is still simpler.",
    ],
    related: ["aria-roles", "aria-required-children", "button-name", "image-alt"],
  },

  "aria-deprecated-role": {
    title: "Deprecated ARIA Roles Were Used: How to Fix",
    description:
      "The ARIA role directory, and the DPUB roles doc-biblioentry and doc-endnote, are deprecated. What the message means and what to use instead.",
    h1: "Deprecated ARIA roles were used",
    lighthouse: "Deprecated ARIA roles were used",
    meaning: [
      "Over time the ARIA standards have retired a few roles. Browsers and screen readers may stop supporting them, so a page that still uses them can lose meaning without any change on your side. This message means an element uses one of those retired roles.",
      "In axe-core 4.14 the deprecated roles are `directory` (retired in WAI-ARIA 1.2; use `list`) and, from the digital publishing roles, `doc-biblioentry` and `doc-endnote` (use `listitem` inside a list with `doc-bibliography` or `doc-endnotes`).",
    ],
    who: [
      "Screen-reader users, as support for the old role fades: the element can end up announced as plain text with no structure.",
    ],
    find: [
      "Run the checker on the page: the report names the element and the role.",
      "Search your code for `role=\"directory\"`, `doc-biblioentry` and `doc-endnote`. They are most common in older templates and in e-book or academic publishing tools.",
    ],
    steps: [
      "Replace `role=\"directory\"` with a native list (`<ul>` or `<ol>`), or with `role=\"list\"` and `role=\"listitem\"` children.",
      "For bibliographies and endnotes, use a list of `<li>`s inside the element with `role=\"doc-bibliography\"` or `role=\"doc-endnotes\"`.",
      "Run the check again.",
    ],
    examples: [
      {
        label: "A table of contents",
        before: '<div role="directory">\n  <a href="#intro">Introduction</a>\n  <a href="#setup">Setup</a>\n</div>',
        after: '<ul>\n  <li><a href="#intro">Introduction</a></li>\n  <li><a href="#setup">Setup</a></li>\n</ul>',
      },
    ],
    related: ["aria-roles", "list", "aria-allowed-attr"],
  },

  "aria-dialog-name": {
    title: "Dialog Elements Do Not Have Accessible Names: How to Fix",
    description:
      "A role=\"dialog\" or alertdialog has no name, so screen readers can’t say what opened. What the message means and how to fix it with aria-labelledby.",
    h1: "Elements with `role=\"dialog\"` or `role=\"alertdialog\"` do not have accessible names",
    lighthouse: "Elements with `role=\"dialog\"` or `role=\"alertdialog\"` do not have accessible names.",
    meaning: [
      "When a dialog opens, a screen reader announces its name, so the user knows what just appeared: “Sign up for our newsletter, dialog”. This message means an element marked with `role=\"dialog\"` or `role=\"alertdialog\"` has no name, so it is announced as just “dialog”.",
      "A heading inside the dialog doesn’t count by itself. The name has to be attached with `aria-labelledby` (pointing at the heading) or `aria-label`.",
    ],
    who: [
      "Screen-reader users hear that something opened, but not what it is, so they have to read through it to find out whether it is a cookie notice, an error or a form. It is a best practice in axe, but naming dialogs is part of the ARIA dialog pattern.",
    ],
    find: [
      "Run the checker with “Also show best-practice suggestions” ticked, with the dialog open: the report shows the dialog element.",
      "Search your code for `role=\"dialog\"` and `role=\"alertdialog\"` without `aria-labelledby` or `aria-label`. Modal libraries, cookie banners and chat widgets are the usual places.",
    ],
    steps: [
      "Give the dialog’s heading an `id`, and add `aria-labelledby` with that id to the dialog.",
      "If the dialog has no visible heading, add `aria-label` with a short name.",
      "For an `alertdialog`, also point `aria-describedby` at the message text, so it is read straight away.",
    ],
    examples: [
      {
        label: "A newsletter dialog",
        before: '<div role="dialog" aria-modal="true">\n  <h2>Get our newsletter</h2>\n  …\n</div>',
        after: '<div role="dialog" aria-modal="true" aria-labelledby="nl-title">\n  <h2 id="nl-title">Get our newsletter</h2>\n  …\n</div>',
      },
    ],
    pitfalls: [
      "The native `<dialog>` element isn’t checked by this rule, but it needs a name just as much. Use `aria-labelledby` on it the same way.",
      "A `title` attribute also gives the dialog a name and passes, but `aria-labelledby` keeps the spoken name the same as the visible heading.",
    ],
    related: ["aria-hidden-body", "aria-tooltip-name", "button-name", "aria-command-name"],
  },

  "aria-tooltip-name": {
    title: "ARIA Tooltip Elements Do Not Have Accessible Names: Fix",
    description:
      "A role=\"tooltip\" element is empty or has no name, so there is nothing for screen readers to read. What it means and how to fix it.",
    h1: "ARIA `tooltip` elements do not have accessible names",
    lighthouse: "ARIA `tooltip` elements do not have accessible names.",
    meaning: [
      "A tooltip is the small popup that explains a control when you hover over it or focus it. Marked up with `role=\"tooltip\"`, its text is what a screen reader reads. This message means an element with that role has no text and no `aria-label`, `aria-labelledby` or `title`, so there is nothing to read.",
      "It usually happens when a script creates the tooltip container when the page loads and fills in the text only when it opens, or draws the text with CSS (`content:` in a `::before`) or an image.",
    ],
    who: [
      "Screen-reader users miss the explanation. If the tooltip names an icon-only button, they don’t learn what the button does.",
    ],
    find: [
      "Run the checker on the page, ideally with the tooltip open: the report shows the empty tooltip element.",
      "Search your code for `role=\"tooltip\"` and check what is inside it in the rendered page.",
    ],
    steps: [
      "Put the tooltip’s words inside the element as real text.",
      "Connect it to its control with `aria-describedby` on the control, pointing at the tooltip’s `id`.",
      "If your script fills the text only when it opens, either render the text from the start (hidden until needed) or add the role only when the text is there.",
    ],
    examples: [
      {
        label: "A tooltip filled in by a script",
        before: '<button aria-describedby="tip">Copy</button>\n<div role="tooltip" id="tip"></div>',
        after: '<button aria-describedby="tip">Copy</button>\n<div role="tooltip" id="tip" hidden>Copies the link to your clipboard</div>',
      },
    ],
    pitfalls: [
      "A tooltip must not be the only name of an icon button. Give the button its own `aria-label` too; the tooltip then adds a description.",
      "Tooltips that appear on hover also need to appear on keyboard focus, stay while the pointer is over them, and close with Escape (WCAG 1.4.13).",
    ],
    related: ["button-name", "aria-dialog-name", "aria-progressbar-name", "aria-command-name"],
  },

  "aria-progressbar-name": {
    title: "ARIA progressbar Elements Do Not Have Accessible Names: Fix",
    description:
      "A role=\"progressbar\" has no name, so screen readers say “progress bar, 40%” without saying progress of what. How to fix it with aria-label.",
    h1: "ARIA `progressbar` elements do not have accessible names",
    lighthouse: "ARIA `progressbar` elements do not have accessible names.",
    meaning: [
      "A progress bar made with `role=\"progressbar\"` needs a name that says what is progressing: “Upload progress”, “Step 2 of 4”. This message means a progress bar has no `aria-label`, `aria-labelledby` or `title`.",
      "Text inside the element doesn’t give it a name. A progress bar’s children are treated as decoration, so “Uploading…” written inside it isn’t used as the name.",
    ],
    who: [
      "Screen-reader users hear “progress bar, 40 percent” with no idea what is loading, which matters most when there are several on a page, or when a long task is running and they are waiting for it.",
    ],
    find: [
      "Run the checker on the page while the progress bar is showing: the report lists each unnamed one.",
      "Search your code (and loading-spinner components) for `role=\"progressbar\"`.",
    ],
    steps: [
      "Add `aria-label` with what is progressing, or `aria-labelledby` pointing at visible text that says it.",
      "Give the current value with `aria-valuenow` (and `aria-valuemin`/`aria-valuemax` if it isn’t 0 to 100). Leave `aria-valuenow` out only when the progress is unknown (a spinner).",
      "Or use the native `<progress>` element with a `<label>`.",
    ],
    examples: [
      {
        label: "An upload progress bar",
        before: '<div role="progressbar" aria-valuenow="40">\n  <div class="fill" style="width:40%"></div>\n</div>',
        after:
          '<span id="up-label">Uploading report.pdf</span>\n<div role="progressbar" aria-labelledby="up-label" aria-valuenow="40">\n  <div class="fill" style="width:40%"></div>\n</div>',
      },
    ],
    pitfalls: [
      "Don’t announce every percentage change with a live region: it floods screen-reader users. Announce the start and the end, and let them check the bar when they want.",
    ],
    related: ["aria-tooltip-name", "aria-dialog-name", "role-img-alt", "aria-required-attr"],
  },

  "nested-interactive": {
    title: "Interactive Controls Must Not Be Nested: How to Fix",
    description:
      "Why axe says interactive controls must not be nested, like a link inside a button or a button inside a tab, who it affects, and how to fix it.",
    h1: "Interactive controls must not be nested",
    meaning: [
      "Some controls are read by screen readers as one single thing: everything inside them is flattened into their name. Buttons, tabs, checkboxes, radio buttons, switches, options, sliders and menu item checkboxes all work this way. This message means one of these controls has another focusable control inside it, such as a link inside a button, a “close” button inside a tab, or a link inside a custom checkbox’s label.",
      "The inner control is part of the outer one’s name, so it isn’t announced as a separate link or button, but it can still get keyboard focus. Keyboard users land on something screen readers don’t describe, and pressing it may trigger the outer control as well, or instead.",
      "In axe 4.14 this rule only checks controls whose content is flattened in this way. A button inside a link isn’t reported by it, but it is still invalid HTML with the same unpredictable behaviour, so treat it the same.",
    ],
    who: [
      "Screen-reader users hear the outer control and miss the inner one, or hear an unnamed stop when they Tab to it. Keyboard users can’t tell what Enter will do. Voice-control users may not be able to target the inner control at all.",
    ],
    find: [
      "Run the checker on the page: the report shows the outer control and lists the focusable elements inside it.",
      "Press Tab through the control. If focus stops twice inside one button, tab or card, that is the problem.",
      "Typical places: product or blog cards built as one big `<button>` or `role=\"button\"` with a link inside, tabs with a close “×” button inside, “I agree to the terms” checkboxes where “terms” is a link inside the clickable label element, and accordion headers with links in them.",
    ],
    steps: [
      "Separate the controls so they sit next to each other rather than one inside the other. A tab and its close button become siblings; a card’s button and its link sit side by side.",
      "For a clickable card, make one real link (usually the title) the only control, and stretch its clickable area over the card with CSS (a `::after` with `position: absolute; inset: 0`). Other buttons in the card sit above it with their own `position: relative`.",
      "For a checkbox whose label includes a link, use a native `<input type=\"checkbox\">` with a `<label>` for the words, and keep the link outside the label, or put the terms link in a separate sentence.",
      "If the inner element doesn’t need to be a control, make it plain text.",
      "Run the check again, then Tab through to confirm each control gets exactly one stop.",
    ],
    examples: [
      {
        label: "A card made of one big button with a link inside",
        before: '<div role="button" tabindex="0" class="card">\n  <h3>Winter jacket</h3>\n  <a href="/size-guide">Size guide</a>\n</div>',
        after:
          '<div class="card">\n  <h3><a href="/jacket" class="card-link">Winter jacket</a></h3>\n  <a href="/size-guide">Size guide</a>\n</div>\n\n/* CSS: make the whole card clickable through the title link */\n.card { position: relative; }\n.card-link::after { content: ""; position: absolute; inset: 0; }\n.card a:not(.card-link) { position: relative; z-index: 1; }',
      },
      {
        label: "A tab with a close button inside",
        before: '<div role="tablist" aria-label="Open files">\n  <div role="tab" aria-selected="true" tabindex="0">\n    report.txt <button aria-label="Close report.txt">×</button>\n  </div>\n</div>',
        after:
          '<div role="tablist" aria-label="Open files">\n  <div role="tab" aria-selected="true" tabindex="0">report.txt</div>\n</div>\n<button aria-label="Close report.txt">×</button>',
      },
    ],
    pitfalls: [
      "Making the inner element unfocusable (`tabindex=\"-1\"`) silences the rule, but mouse users can still click it while keyboard and screen-reader users can’t reach it. Separate the controls instead.",
      "Elements that aren’t focusable, such as an icon or a `<span>`, are fine inside a button.",
    ],
    related: ["button-name", "link-name", "aria-required-children", "aria-hidden-focus"],
  },

  "duplicate-id-aria": {
    title: "ARIA IDs Are Not Unique: How to Fix duplicate-id-aria",
    description:
      "Two elements share an id that a label or ARIA attribute points to, so the wrong text can be used. What “ARIA IDs are not unique” means and how to fix it.",
    h1: "ARIA IDs are not unique",
    lighthouse: "ARIA IDs are not unique",
    meaning: [
      "Labels and ARIA attributes connect elements by `id`: `<label for=\"email\">`, `aria-labelledby=\"title\"`, `aria-describedby=\"hint\"`, `aria-controls=\"menu\"`. Every id on a page should be unique. This message means two or more elements share an id that one of these connections points at.",
      "When an id is used twice, the browser uses the first element with that id. The label, description or error message can end up attached to the wrong field, or a field can get another field’s label.",
      "axe reports this one as “needs review”: it can see the duplicate, but not whether the connection still happens to land on the right element. Our report lists it with the items to check by hand.",
    ],
    who: [
      "Screen-reader users hear the wrong label or hint for a field (a second email field announced as the first), or miss the error message meant for them. People using voice control can’t say the field’s name to reach it if its name is wrong.",
    ],
    find: [
      "Run the checker on the page: the report shows each element whose id is repeated.",
      "In the browser console, run `document.querySelectorAll('#the-id').length`; anything above 1 is a duplicate.",
      "Common causes: a form or component included twice on one page (a search box in the header and again in the menu), a list rendered from a template with a fixed id, or copy-pasted markup.",
    ],
    steps: [
      "Give each element its own id, and update the `for`, `aria-labelledby`, `aria-describedby` or `aria-controls` that point to it.",
      "In components that can appear more than once, generate the id instead of hard-coding it (for example React’s `useId()`, or a counter or prefix per instance).",
      "Check that each label and description now belongs to the right field, using the Accessibility pane in Chrome DevTools.",
    ],
    examples: [
      {
        label: "The same newsletter form in the header and footer",
        before: '<label for="email">Email</label>\n<input id="email" type="email">\n…\n<label for="email">Email</label>\n<input id="email" type="email">',
        after: '<label for="email-top">Email</label>\n<input id="email-top" type="email">\n…\n<label for="email-footer">Email</label>\n<input id="email-footer" type="email">',
      },
    ],
    pitfalls: [
      "Hidden copies count. A mobile menu hidden with CSS that repeats the desktop form’s ids still causes the clash.",
      "Duplicate ids that nothing points at aren’t reported by this rule. They can still break scripts and in-page links, so it is worth keeping all ids unique.",
    ],
    related: ["label", "aria-valid-attr-value", "form-field-multiple-labels", "aria-input-field-name"],
  },
};

