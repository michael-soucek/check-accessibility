// How a person checks each WCAG success criterion by hand.
//
// Written in our own plain words (not copied from W3C), short enough to
// follow while looking at the page. Every step is something a non-expert
// can do with a keyboard, the browser's zoom, and a free screen reader
// (VoiceOver on Mac/iPhone, NVDA on Windows, TalkBack on Android).
// Each criterion links to W3C's "Understanding" page for the full detail.
//
// `onlyIf`: the criterion only applies when the page has this kind of
// content. If it doesn't, the person marks it "Doesn't apply".

export type ManualTest = { steps: string[]; onlyIf?: string };

export const MANUAL_TESTS: Record<string, ManualTest> = {
  // 1. Perceivable
  "1.1.1": {
    steps: [
      "For each image, icon and chart, read its alt text (a screen reader, or a browser extension that shows alt text).",
      "Ask: would someone who can’t see the image get the same information or purpose? A logo link should say where it goes, not “logo”.",
      "Purely decorative images should have empty alt (alt=\"\") so screen readers skip them.",
    ],
  },
  "1.2.1": {
    onlyIf: "the page has audio-only or video-only recordings (e.g. a podcast, or a video with no sound)",
    steps: ["Audio-only: is there a full text transcript?", "Video-only: is there a text description or an audio track that describes what happens?"],
  },
  "1.2.2": {
    onlyIf: "the page has recorded video with sound",
    steps: ["Turn captions on. Do they cover all speech and important sounds (laughter, alarms, music cues)?", "Spot-check that they’re accurate and in sync, not auto-generated gibberish."],
  },
  "1.2.3": {
    onlyIf: "the page has recorded video",
    steps: ["Watch with your eyes closed. Is anything important shown but never said?", "If so, there must be audio description or a full text alternative that includes it."],
  },
  "1.2.4": {
    onlyIf: "the page has live video or audio (a livestream)",
    steps: ["During a live stream, are real-time captions available?"],
  },
  "1.2.5": {
    onlyIf: "the page has recorded video",
    steps: ["Watch with your eyes closed. If something important is only visible, is there an audio-described version?"],
  },
  "1.2.6": {
    onlyIf: "the page has recorded video with sound",
    steps: ["Is there sign-language interpretation of the audio?"],
  },
  "1.2.7": {
    onlyIf: "the page has recorded video where the pauses are too short to describe what’s shown",
    steps: ["Is there an extended audio description version, where the video pauses to make room for the description?"],
  },
  "1.2.8": {
    onlyIf: "the page has recorded video",
    steps: ["Is there a full text alternative (like a script) covering all speech and everything important that is shown?"],
  },
  "1.2.9": {
    onlyIf: "the page has live audio-only content (e.g. a live radio stream)",
    steps: ["Is there a live text alternative, such as real-time captions or a live transcript?"],
  },
  "1.3.1": {
    steps: [
      "Anything that looks like a heading should be a real heading; lists should be real lists; data tables need header cells.",
      "With a screen reader, jump by headings and list the form fields: does the structure you hear match what you see?",
      "Every form field should announce its visible label.",
    ],
  },
  "1.3.2": {
    steps: ["Read the page with a screen reader from top to bottom. Does the order still make sense?", "Watch for multi-column layouts or side boxes that get read in the wrong place."],
  },
  "1.3.3": {
    steps: ["Look for instructions that rely only on shape, position, size or sound, like “click the round button” or “see the box on the right”.", "Each should also name the thing (“the Search button”)."],
  },
  "1.3.4": {
    steps: ["On a phone or tablet, turn the screen sideways and back. Does the page work in both, without being locked to one?"],
  },
  "1.3.5": {
    onlyIf: "the page has form fields asking for the user’s own details (name, email, address, phone…)",
    steps: ["Start filling the form: does the browser offer to autofill name, email, address?", "In the code, those fields should have the right autocomplete value (e.g. autocomplete=\"email\")."],
  },
  "1.3.6": {
    steps: ["Are the purposes of icons, regions and controls marked up in code (landmarks, autocomplete values), so tools can adapt them for people with cognitive disabilities?"],
  },
  "1.4.1": {
    steps: [
      "Look for anything shown only by colour: links within text, required fields, errors, chart lines, “green means available”.",
      "Each needs a second clue too: an underline, an icon, a text label or a pattern.",
    ],
  },
  "1.4.2": {
    onlyIf: "the page plays sound by itself",
    steps: ["If sound plays automatically for more than 3 seconds, can you pause it or turn it down, using a control near the top of the page?"],
  },
  "1.4.3": {
    steps: [
      "The automated scan checks most text. Check what it can’t: text over images or gradients, text in hover and focus states, and placeholder text.",
      "Use a contrast checker: normal text needs 4.5:1, large text 3:1.",
    ],
  },
  "1.4.4": {
    steps: ["Zoom the browser to 200% (Ctrl/Cmd and +).", "Is all text still readable, with nothing cut off, overlapping or hidden?"],
  },
  "1.4.5": {
    steps: ["Look for pictures of text: headings, quotes or buttons made as images.", "Except logos, these should be real text (try selecting the text with the mouse)."],
  },
  "1.4.6": {
    steps: ["Like 1.4.3, but stricter: normal text needs 7:1, large text 4.5:1. Check text over images and in hover/focus states too."],
  },
  "1.4.7": {
    onlyIf: "the page has recorded speech with background sound",
    steps: ["Is the background sound much quieter than the speech (about 4 times quieter), or can it be turned off?"],
  },
  "1.4.8": {
    steps: [
      "Can users choose text and background colours? Is text no wider than 80 characters per line, not justified, with line spacing of about 1.5?",
      "At 200% zoom, can you read a line without scrolling sideways?",
    ],
  },
  "1.4.9": {
    steps: ["Apart from logos, is there any image of text at all? There shouldn’t be."],
  },
  "1.4.10": {
    steps: [
      "Make the browser window 1280 pixels wide and zoom to 400%. That’s like a 320-pixel-wide phone.",
      "Can you read everything by scrolling only up and down? Data tables, maps and diagrams may scroll sideways.",
    ],
  },
  "1.4.11": {
    steps: [
      "Check the edges of text boxes, checkboxes and buttons, the focus outline, and the parts of icons and charts you need to understand them.",
      "Each needs 3:1 contrast against what’s next to it.",
    ],
  },
  "1.4.12": {
    steps: [
      "Apply a text-spacing bookmarklet (it increases line, paragraph, letter and word spacing).",
      "Is any text cut off or overlapping afterwards?",
    ],
  },
  "1.4.13": {
    onlyIf: "the page shows tooltips, pop-ups or menus on hover or focus",
    steps: [
      "Make a tooltip or hover menu appear. Can you close it with Esc without moving the mouse?",
      "Can you move the mouse onto it without it vanishing? Does it stay until you move away or dismiss it?",
    ],
  },

  // 2. Operable
  "2.1.1": {
    steps: [
      "Put the mouse away. Use Tab, Shift+Tab, Enter, Space and the arrow keys.",
      "Can you reach and use every link, button, menu, form field, slider and video control?",
    ],
  },
  "2.1.2": {
    steps: ["Tab through the whole page, including pop-ups, embedded videos and maps.", "Can you always Tab (or Esc) back out? If you get stuck somewhere, that’s a failure."],
  },
  "2.1.3": {
    steps: ["Like 2.1.1 with no exceptions: everything must work by keyboard, even drawing or drag-based features."],
  },
  "2.1.4": {
    onlyIf: "the site has keyboard shortcuts that use a single letter, number or symbol",
    steps: ["Can single-key shortcuts be turned off or remapped, or do they only work while that widget has focus?", "Speech-input users can trigger them by accident."],
  },
  "2.2.1": {
    onlyIf: "something on the page has a time limit (session timeout, quiz timer, auto-advancing content)",
    steps: ["Is the user warned before time runs out and given at least 20 seconds to extend it with a simple action? Or can it be turned off?"],
  },
  "2.2.2": {
    onlyIf: "something moves, blinks, scrolls or auto-updates for more than 5 seconds",
    steps: ["Carousels, animations, tickers, auto-updating feeds: is there a pause, stop or hide control?"],
  },
  "2.2.3": {
    steps: ["Apart from live events, is there any time limit at all? There shouldn’t be."],
  },
  "2.2.4": {
    steps: ["Can users postpone or turn off interruptions such as pop-ups, chat prompts and alerts, except emergencies?"],
  },
  "2.2.5": {
    onlyIf: "users sign in",
    steps: ["Let the session time out while you’re filling something in, then sign in again. Is your data still there?"],
  },
  "2.2.6": {
    onlyIf: "data could be lost after a period of inactivity",
    steps: ["Are users told how long they can be inactive before data is lost, unless it’s kept for 20 hours or more?"],
  },
  "2.3.1": {
    onlyIf: "the page has flashing content (video, animation)",
    steps: ["Does anything flash more than 3 times in one second? If so, it must be small and not bright red. When in doubt, use a flash analysis tool such as PEAT."],
  },
  "2.3.2": {
    onlyIf: "the page has flashing content",
    steps: ["Nothing should flash more than 3 times in any one second, whatever its size."],
  },
  "2.3.3": {
    onlyIf: "the page animates when you scroll or click (parallax, sliding panels)",
    steps: ["Turn on “Reduce motion” in your operating system. Do these animations stop? Or is there a setting to stop them?"],
  },
  "2.4.1": {
    steps: ["Load the page and press Tab once. Is there a “Skip to content” link (it may appear only on focus)?", "Or are there headings and landmarks that a screen reader can jump between?"],
  },
  "2.4.2": {
    steps: ["Look at the browser tab. Does the title say what this page is and which site it belongs to (e.g. “Contact us – Acme”)?"],
  },
  "2.4.3": {
    steps: ["Tab through the page. Does focus move in a logical order, roughly matching the reading order?", "When a dialog opens, does focus go into it, and back to the button when it closes?"],
  },
  "2.4.4": {
    steps: ["Look at every link. From its text plus its sentence or list item, can you tell where it goes?", "“Click here” or “Read more” on their own are failures unless the surrounding text explains them."],
  },
  "2.4.5": {
    steps: ["Apart from step-by-step processes, is there more than one way to find this page: menu, search, site map or links from related pages?"],
  },
  "2.4.6": {
    steps: ["Read the headings and form labels on their own. Does each describe what follows, or what to enter?"],
  },
  "2.4.7": {
    steps: ["Tab through the page. Can you always see where the keyboard focus is?", "An outline that’s been removed, or is too faint to see, is a failure."],
  },
  "2.4.8": {
    steps: ["Can you tell where you are in the site: breadcrumbs, a highlighted menu item, or a step indicator?"],
  },
  "2.4.9": {
    steps: ["Read just the link text, with nothing around it. Is it clear where each link goes?"],
  },
  "2.4.10": {
    steps: ["Is long content broken into sections, each with its own heading?"],
  },
  "2.4.11": {
    steps: ["Tab through the page, especially past sticky headers, cookie banners and chat buttons.", "Is the focused item ever completely hidden behind them?"],
  },
  "2.4.12": {
    steps: ["Like 2.4.11 but stricter: no part of the focused item may be hidden by sticky content."],
  },
  "2.4.13": {
    steps: ["Is the focus indicator big and clear: at least as thick as a 2-pixel outline around the item, with 3:1 contrast between focused and unfocused?"],
  },
  "2.5.1": {
    onlyIf: "something uses swipes, pinches or multi-finger gestures",
    steps: ["Carousels, maps, sliders: can each be used with a single tap or click too (e.g. arrow buttons, + and − for zoom)?"],
  },
  "2.5.2": {
    steps: ["Press the mouse button down on a button, then drag off it before letting go.", "The action should not happen on the press, only on release, so mistakes can be undone."],
  },
  "2.5.3": {
    steps: ["For buttons and links with visible text, does the name a screen reader hears start with, or include, that visible text?", "Speech-input users say what they see (“click Search”)."],
  },
  "2.5.4": {
    onlyIf: "something is triggered by shaking or tilting the device",
    steps: ["Is there also a normal button for it, and can the motion trigger be switched off?"],
  },
  "2.5.5": {
    steps: ["Are click/tap targets at least 44 by 44 pixels (except links inside sentences)?"],
  },
  "2.5.6": {
    steps: ["On a touch device with a keyboard or mouse attached, can you switch freely between input methods?"],
  },
  "2.5.7": {
    onlyIf: "something works by dragging (sliders, sortable lists, maps)",
    steps: ["Can you do the same thing without dragging, by single clicks or taps (e.g. arrow buttons, or “move up/down”)?"],
  },
  "2.5.8": {
    steps: [
      "The scan checks many targets. Look for small icons and tightly packed links it may have missed.",
      "Each target should be at least 24 by 24 pixels, or have enough space around it.",
    ],
  },

  // 3. Understandable
  "3.1.1": {
    steps: ["The scan checks that a language is set. Check it’s the right one: an English page must not say lang=\"fr\"."],
  },
  "3.1.2": {
    onlyIf: "the page has passages in another language",
    steps: ["Is each passage in another language marked with its own lang attribute, so screen readers pronounce it correctly?"],
  },
  "3.1.3": {
    steps: ["Are jargon, idioms and unusual words explained, in the text, a glossary or a tooltip?"],
  },
  "3.1.4": {
    steps: ["Is each abbreviation spelled out the first time it’s used, or linked to its meaning?"],
  },
  "3.1.5": {
    steps: ["Is the text readable at lower-secondary school level? If not, is there a simpler summary or version?"],
  },
  "3.1.6": {
    steps: ["Where a word’s meaning depends on how it’s pronounced, is the pronunciation given?"],
  },
  "3.2.1": {
    steps: ["Tab onto every control. Nothing should happen just because something got focus: no new page, pop-up or form submission."],
  },
  "3.2.2": {
    steps: ["Change dropdowns, checkboxes and fields. Nothing big should happen until you press a button, unless you were told beforehand."],
  },
  "3.2.3": {
    steps: ["Open a few pages of the site. Are the menu and other repeated links in the same order on every page?"],
  },
  "3.2.4": {
    steps: ["Things that do the same job should look and be named the same everywhere (e.g. the search button isn’t “Search” on one page and “Find” on another)."],
  },
  "3.2.5": {
    steps: ["Do big changes (new windows, auto-redirects, content swaps) only happen when the user asks for them?"],
  },
  "3.2.6": {
    onlyIf: "the site offers help (contact details, chat, FAQ) on several pages",
    steps: ["Is that help in the same place on every page where it appears?"],
  },
  "3.3.1": {
    onlyIf: "the page has a form",
    steps: ["Submit the form with mistakes and empty required fields.", "Is each error described in text, and is it clear which field it belongs to? A red border alone isn’t enough."],
  },
  "3.3.2": {
    onlyIf: "the page has a form or other inputs",
    steps: ["Does every field have a visible label (not just placeholder text that vanishes)?", "Are format rules (e.g. date format, password rules) stated up front?"],
  },
  "3.3.3": {
    onlyIf: "the page has a form",
    steps: ["When you make a mistake, does the error say how to fix it (e.g. “Enter a date like 31/12/2026”)?"],
  },
  "3.3.4": {
    onlyIf: "the page makes legal commitments, payments, or changes to stored data",
    steps: ["Before the final submit, can the user review and correct their answers, confirm, or undo afterwards?"],
  },
  "3.3.5": {
    onlyIf: "the page has a form",
    steps: ["Is help available next to fields that need it: examples, explanations, or a link to help?"],
  },
  "3.3.6": {
    onlyIf: "the page has a form",
    steps: ["For every form that submits information, can users review, confirm or undo?"],
  },
  "3.3.7": {
    onlyIf: "the page is part of a multi-step process",
    steps: ["Is information you’ve already entered in this process filled in for you, or offered to pick, rather than asked for again?"],
  },
  "3.3.8": {
    onlyIf: "users sign in",
    steps: [
      "Can you sign in without remembering or transcribing something? Password managers and paste must work.",
      "Puzzles and character CAPTCHAs need an alternative; picking objects in images is allowed at this level.",
    ],
  },
  "3.3.9": {
    onlyIf: "users sign in",
    steps: ["Like 3.3.8, but recognising objects or your own photos is not allowed either."],
  },

  // 4. Robust
  "4.1.1": {
    steps: ["Obsolete: W3C removed this criterion in WCAG 2.2 and says to treat it as always met for HTML. Mark it as passing."],
  },
  "4.1.2": {
    steps: [
      "With a screen reader, go to every custom control: menus, tabs, accordions, toggles, sliders.",
      "Does each say what it is (“button”, “tab”), its name, and its state (“expanded”, “selected”, “checked”), and announce changes?",
    ],
  },
  "4.1.3": {
    steps: [
      "Trigger status messages: add to cart, search results count, “saved”, form errors.",
      "Does a screen reader announce them without you having to move focus to them?",
    ],
  },
};
