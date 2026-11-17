// Functions that run INSIDE the web page being checked.
//
// Chrome copies each function's source code into the page
// (chrome.scripting.executeScript({ func })), so every function here must be
// self-contained: no imports, no variables from outside, only its arguments
// and the page's own globals. They run in an "isolated world": they see the
// page's HTML, but not the page's JavaScript, and the page can't see them.

import type { AxeRun } from "@/lib/axeReport";
import type { Location } from "@/lib/runScan";

export type PageScan = {
  run: AxeRun;
  ruleImpact: Record<string, unknown>;
  locations: Record<string, Location | null>; // by selector
  axeVersion: string;
  url: string;
  title: string;
  frames: number; // iframes we could not look inside
  passwordField: boolean;
};

/** Runs axe-core (already injected from axe.min.js) on the page and trims the result for transport. */
export async function scanPage(ruleIds: string[]): Promise<PageScan> {
  type AnyAxe = {
    run: (ctx: Document, opts: unknown) => Promise<any>;
    _audit: { rules: { id: string; impact?: string }[] };
    version: string;
  };
  const axe = (globalThis as unknown as { axe?: AnyAxe }).axe;
  if (!axe) throw new Error("axe-core did not load on this page.");

  // iframes: false - looking inside other sites' frames would need permission
  // for every site; we say so in the report instead of guessing.
  const r = await axe.run(document, { runOnly: { type: "rule", values: ruleIds }, iframes: false });

  // Find an element by axe's selector, walking into shadow roots ("a >>> b").
  const find = (selector: string): Element | null => {
    let root: Document | ShadowRoot = document;
    let el: Element | null = null;
    for (const part of selector.split(" >>> ")) {
      el = root.querySelector(part);
      if (!el) return null;
      if (el.shadowRoot) root = el.shadowRoot;
    }
    return el;
  };

  // Where an element sits: landmark region, nearest heading above it, its own text.
  const REGIONS: [string, string][] = [
    ["header, [role=banner]", "header"],
    ["nav, [role=navigation]", "navigation"],
    ["main, [role=main]", "main content"],
    ["footer, [role=contentinfo]", "footer"],
    ["aside, [role=complementary]", "sidebar"],
    ["form, [role=search]", "form"],
    ["dialog, [role=dialog]", "dialog"],
  ];
  const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6"));
  const locate = (selector: string) => {
    const el = find(selector);
    if (!el) return null;
    // Inside shadow DOM, closest() stops at the shadow root; use the outermost host for regions and headings.
    let outer: Element = el;
    while (outer.getRootNode() instanceof ShadowRoot) outer = (outer.getRootNode() as ShadowRoot).host;
    let region = "page (outside any landmark region)";
    for (const [query, name] of REGIONS) {
      if (outer.closest(query)) {
        region = name;
        break;
      }
    }
    let nearestHeading: string | null = null;
    for (const h of headings) {
      const before = h.compareDocumentPosition(outer) & Node.DOCUMENT_POSITION_FOLLOWING;
      if (before || h.contains(outer)) nearestHeading = (h.textContent || "").trim().slice(0, 80);
      else break;
    }
    // A file name says more than a whole address; an embedded (data:) image has none.
    const file = (u: string | null) =>
      !u ? "" : u.startsWith("data:") ? "an embedded image" : decodeURIComponent(u.split(/[?#]/)[0]!.split("/").pop() || u);
    const own =
      (el as HTMLElement).innerText?.trim() ||
      el.getAttribute("alt") ||
      el.getAttribute("aria-label") ||
      el.getAttribute("title") ||
      file(el.getAttribute("src")) ||
      el.getAttribute("href") ||
      "";
    return { region, nearestHeading: nearestHeading || null, text: own.slice(0, 80) || null };
  };

  const selectorOf = (target: unknown[]) => (target as unknown[]).flat(2).map(String).join(" >>> ");
  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "…" : s);

  const locations: Record<string, any> = {};
  for (const v of r.violations) {
    for (const node of v.nodes) {
      const sel = selectorOf(node.target);
      if (!(sel in locations)) locations[sel] = locate(sel);
      node.html = clip(node.html, 1500); // a huge element (a whole SVG) shouldn't bloat the report
    }
  }
  // Passed and not-applicable rules: we only need which rule, its tags and severity, not every element.
  const slim = (list: any[]) => list.map((x) => ({ ...x, nodes: [] }));
  // Needs-review rules: keep how many elements, not their details.
  const counted = (list: any[]) => list.map((x) => ({ ...x, nodes: x.nodes.map((n: any) => ({ ...n, html: clip(n.html, 300), any: [], all: [], none: [] })) }));

  return {
    run: { violations: r.violations, incomplete: counted(r.incomplete), passes: slim(r.passes), inapplicable: slim(r.inapplicable) },
    ruleImpact: Object.fromEntries(axe._audit.rules.map((x) => [x.id, x.impact])),
    locations,
    axeVersion: axe.version,
    url: location.href,
    title: document.title,
    frames: document.querySelectorAll("iframe, frame").length,
    passwordField: !!document.querySelector('input[type="password"]'),
  };
}

/**
 * Scrolls to an element and outlines it, without touching the element's own
 * styles: we draw a separate box on top and remove it after a few seconds.
 * Returns what happened so the panel can say so.
 */
export function highlightOnPage(selector: string, label: string): "shown" | "hidden" | "missing" {
  const ID = "__checkaccessibility-highlight";
  document.getElementById(ID)?.remove();
  const prev = (window as unknown as { __caTimer?: number }).__caTimer;
  if (prev) clearTimeout(prev);

  let root: Document | ShadowRoot = document;
  let el: Element | null = null;
  for (const part of selector.split(" >>> ")) {
    el = root.querySelector(part);
    if (!el) return "missing";
    if (el.shadowRoot) root = el.shadowRoot;
  }
  if (!el) return "missing";

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
  const first = el.getBoundingClientRect();
  if (first.width === 0 && first.height === 0) return "hidden";

  const box = document.createElement("div");
  box.id = ID;
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    position: "fixed",
    zIndex: "2147483647",
    pointerEvents: "none",
    outline: "4px solid #d10000",
    outlineOffset: "2px",
    boxShadow: "0 0 0 6px rgba(255,255,255,.9), 0 0 0 9999px rgba(0,0,0,.18)",
    borderRadius: "2px",
    transition: reduce ? "none" : "opacity .3s",
  });
  const tag = document.createElement("span");
  tag.textContent = label;
  Object.assign(tag.style, {
    position: "absolute",
    left: "-4px",
    bottom: "100%",
    marginBottom: "8px",
    background: "#d10000",
    color: "#fff",
    font: "600 13px/1.3 system-ui, sans-serif",
    padding: "3px 8px",
    borderRadius: "3px",
    whiteSpace: "nowrap",
  });
  box.appendChild(tag);
  document.documentElement.appendChild(box);

  // Follow the element while the page scrolls (smooth scrolling, sticky headers).
  const target = el;
  const place = () => {
    if (!box.isConnected) return;
    const r = target.getBoundingClientRect();
    Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    // Keep the label on screen: below the element when there's no room above
    // it, and pulled left when the element is near the right edge.
    const below = r.top < tag.offsetHeight + 12;
    const flip = r.left + tag.offsetWidth > window.innerWidth - 8;
    Object.assign(tag.style, {
      top: below ? "100%" : "auto",
      bottom: below ? "auto" : "100%",
      marginTop: below ? "8px" : "0",
      marginBottom: below ? "0" : "8px",
      left: flip ? "auto" : "-4px",
      right: flip ? "-4px" : "auto",
    });
    requestAnimationFrame(place);
  };
  place();
  (window as unknown as { __caTimer?: number }).__caTimer = window.setTimeout(() => box.remove(), 6000);
  return "shown";
}
