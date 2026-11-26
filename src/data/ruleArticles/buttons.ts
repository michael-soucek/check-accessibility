// Fix guide articles: buttons.
import type { RuleArticle } from "./types";

export const ARTICLES_BUTTONS: Record<string, RuleArticle> = {
  "button-name": {
    title: "Buttons Do Not Have an Accessible Name: How to Fix",
    description:
      "What “Buttons do not have an accessible name” means, who it affects, and how to fix it: text, aria-label for icon buttons, and a before/after example.",
    h1: "Buttons do not have an accessible name",
    lighthouse: "Buttons do not have an accessible name",
    meaning: [
      "Every `<button>` needs a name: the words a screen reader says when someone reaches it, and what voice-control users say to press it. The name normally comes from the text inside the button. This message means at least one button has no text and nothing else that gives it a name, so it is announced as just “button”.",
      "It almost always happens with icon-only buttons: a close “×” drawn with an SVG, a hamburger menu, a search magnifying glass, a play button, or a slider’s arrows. The icon means something to people who can see it, but there are no words in the code.",
    ],
    who: [
      "Blind and low-vision people using a screen reader hear “button” with no hint of what it does, so they have to press it to find out, or give up. People using voice control (saying “click Search”) can’t target a button that has no name. Some speech and translation tools skip it too.",
    ],
    find: [
      "Run the checker on the page: each failing button is listed with a screenshot outline and a selector.",
      "Or right-click the button in Chrome, choose Inspect, and open the Accessibility pane in DevTools. “Name” is empty for a failing button.",
      "Look for buttons whose only content is an `<svg>`, an `<img>` with no alt, an icon font (`<i class=\"icon-close\">`), or nothing at all (a CSS background image).",
    ],
    steps: [
      "If the button has room for a visible word, put the word inside the button. Visible text helps everyone, not only screen-reader users.",
      "For an icon-only button, add `aria-label` with what the button does (“Close”, “Open menu”, “Search”), not what the icon looks like (“X”, “three lines”).",
      "Hide the icon itself from assistive technology with `aria-hidden=\"true\"` on the `<svg>` or icon element, so it isn’t read as well.",
      "If the icon is an `<img>`, you can give the image alt text instead of the button an aria-label: the image’s alt becomes the button’s name.",
      "Run the check again to confirm the button now has a name.",
    ],
    examples: [
      {
        label: "Icon-only close button",
        before: '<button class="close">\n  <svg viewBox="0 0 24 24">…</svg>\n</button>',
        after: '<button class="close" aria-label="Close">\n  <svg viewBox="0 0 24 24" aria-hidden="true">…</svg>\n</button>',
      },
      {
        label: "Button with an image inside",
        before: '<button><img src="search.svg"></button>',
        after: '<button><img src="search.svg" alt="Search"></button>',
      },
    ],
    pitfalls: [
      "A `title` attribute does give the button a name, so the check passes, but it shows only on mouse hover and some screen readers ignore it. Prefer visible text or `aria-label`.",
      "Visually hidden text (a class that clips the text off screen) works as well as `aria-label`, and is translated by browser translation tools, which `aria-label` sometimes is not.",
      "If the button has visible text and an `aria-label`, the `aria-label` replaces the text for screen readers. Keep the visible words at the start of the label, or voice-control users can’t press it by saying what they see.",
      "This rule covers `<button>` elements. Buttons made with `<input type=\"button\">` or `type=\"submit\"` have their own rule, and `<div role=\"button\">` falls under the ARIA command rule.",
    ],
    related: ["link-name", "aria-command-name", "input-button-name"],
  },
};
