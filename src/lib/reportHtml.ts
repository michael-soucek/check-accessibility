// Turns a ScanReport into a self-contained HTML page.
// The report itself must be accessible: real headings, a skip link,
// text labels (never colour alone), alt text on every screenshot,
// and good contrast. We scan our own report in the tests.

import type { Instance, Issue, ScanReport } from "./runScan.js";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const IMPACT_LABEL: Record<string, string> = {
  critical: "Critical: blocks some people completely",
  serious: "Serious: makes the page very hard to use",
  moderate: "Moderate: causes real difficulty",
  minor: "Minor: an annoyance",
};

const INSTANCES_SHOWN = 5;

// A small colour sample. It has no text inside, so it can't fail contrast
// itself; the colour value is always written next to it in normal text.
const chip = (color: string) =>
  `<span class="chip" style="background:${esc(color)}" aria-hidden="true"></span>`;

function instanceHtml(issue: Issue, inst: Instance, n: number): string {
  const loc = inst.location;
  const where = loc
    ? `In the <strong>${esc(loc.region)}</strong>${
        loc.nearestHeading ? `, under the heading “${esc(loc.nearestHeading)}”` : ""
      }${loc.text ? `. Element text: “${esc(loc.text)}”` : ""}.`
    : "Inside an iframe or shadow DOM, so it can't be located visually. Use the selector below.";

  const shot = inst.screenshot
    ? `<img src="${esc(inst.screenshot)}" alt="Screenshot of the page with this element outlined in red" loading="lazy">`
    : "";

  const c = inst.contrast;
  const contrast = c
    ? `<div class="contrast">
        <p>Contrast is <strong>${c.ratio}:1</strong>. It needs at least <strong>${c.required}:1</strong>.</p>
        <ul class="swatches">
          <li>${chip(c.foreground)} Current text <code>${esc(c.foreground)}</code> on ${chip(c.background)} <code>${esc(c.background)}</code>: ${c.ratio}:1 (fails)</li>
          ${
            c.suggestion
              ? `<li>${chip(c.suggestion)} Suggested text <code>${esc(c.suggestion)}</code> on ${chip(c.background)} <code>${esc(c.background)}</code>: ${c.suggestionRatio}:1 (passes)</li>`
              : ""
          }
        </ul>
        ${
          c.suggestion
            ? `<p>Change the text colour to <code>${esc(c.suggestion)}</code> (the closest colour that passes), or darken/lighten the background.</p>`
            : `<p>No text colour reaches the target on this background. Change the background colour instead.</p>`
        }
      </div>`
    : "";

  return `<li class="instance">
    <h4>Example ${n}</h4>
    <p class="where"><span class="label">Where:</span> ${where}</p>
    ${shot}
    <p class="label">Why this element failed:</p>
    ${
      inst.reasons.problems.length
        ? `<ul class="reasons">${inst.reasons.problems.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`
        : ""
    }
    ${
      inst.reasons.anyOf.length
        ? `<p>None of the accepted ways to pass are present. Doing <strong>any one</strong> of these would fix it:</p>
           <ul class="reasons">${inst.reasons.anyOf.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`
        : ""
    }
    ${contrast}
    <p class="label">The element's code:</p>
    <pre><code>${esc(inst.html)}</code></pre>
    <p class="selector"><span class="label">CSS selector</span> (paste into the browser DevTools search to jump to it): <code>${esc(inst.selector)}</code></p>
  </li>`;
}

function issueHtml(issue: Issue, index: number): string {
  const g = issue.guide;
  const count = issue.instances.length;
  const shown = issue.instances.slice(0, INSTANCES_SHOWN);
  const rest = issue.instances.slice(INSTANCES_SHOWN);

  const example =
    g?.before && g?.after
      ? `<div class="example">
          <div><p class="label">Before</p><pre><code>${esc(g.before)}</code></pre></div>
          <div><p class="label">After</p><pre><code>${esc(g.after)}</code></pre></div>
        </div>`
      : "";

  return `<section class="issue impact-${esc(issue.impact)}" aria-labelledby="issue-${index}">
    <h2 id="issue-${index}">${index}. ${esc(issue.title)}</h2>
    <p class="meta">
      <span class="impact">${esc(IMPACT_LABEL[issue.impact] ?? issue.impact)}</span>
      · ${count} element${count === 1 ? "" : "s"} affected
      · WCAG ${issue.wcag.length ? issue.wcag.map(esc).join(", ") : "best practice"}
      · rule <code>${esc(issue.ruleId)}</code>
    </p>
    <h3>Why it matters</h3>
    <p>${esc(g?.why ?? "See the reference link below for details.")}</p>
    <h3>How to fix it</h3>
    <p>${esc(g?.fix ?? "Follow the reasons listed for each element below.")}</p>
    ${example}
    <p><a href="${esc(issue.helpUrl)}">Full reference for this rule (Deque University)</a></p>
    <h3>Where it happens on this page</h3>
    <ol class="instances">${shown.map((inst, i) => instanceHtml(issue, inst, i + 1)).join("")}</ol>
    ${
      rest.length
        ? `<details><summary>Show the other ${rest.length} element${rest.length === 1 ? "" : "s"}</summary>
            <ol class="instances" start="${INSTANCES_SHOWN + 1}">${rest
              .map((inst, i) => instanceHtml(issue, inst, i + INSTANCES_SHOWN + 1))
              .join("")}</ol></details>`
        : ""
    }
  </section>`;
}

export function reportHtml(r: ScanReport): string {
  const byImpact = (imp: string) => r.issues.filter((i) => i.impact === imp).length;
  const totalElements = r.issues.reduce((n, i) => n + i.instances.length, 0);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accessibility report: ${esc(r.pageTitle || r.finalUrl)}</title>
<style>
  :root { --ink:#1a1a1a; --muted:#4a4a4a; --line:#d0d0d0; --bg:#ffffff; --soft:#f4f4f2; --link:#0b57d0;
          --critical:#b00020; --serious:#a14400; --moderate:#6b5300; --minor:#3d5a80; }
  * { box-sizing:border-box; }
  body { margin:0; font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif; color:var(--ink); background:var(--bg); }
  a { color:var(--link); }
  a:focus-visible, summary:focus-visible { outline:3px solid var(--link); outline-offset:2px; }
  .skip { position:absolute; left:-9999px; } .skip:focus { left:16px; top:16px; background:#fff; padding:8px; z-index:1; }
  header, main { max-width:960px; margin:0 auto; padding:24px 16px; }
  header { border-bottom:1px solid var(--line); }
  h1 { font-size:1.6rem; margin:0 0 4px; } h2 { font-size:1.3rem; margin:0 0 6px; }
  h3 { font-size:1rem; margin:18px 0 4px; } h4 { font-size:.95rem; margin:0 0 6px; }
  .muted, .meta { color:var(--muted); }
  .summary { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin:16px 0; padding:0; list-style:none; }
  .summary li { border:1px solid var(--line); border-left-width:6px; padding:10px 12px; }
  .summary .n { display:block; font-size:1.6rem; font-weight:700; }
  .s-critical { border-left-color:var(--critical)!important; } .s-serious { border-left-color:var(--serious)!important; }
  .s-moderate { border-left-color:var(--moderate)!important; } .s-minor { border-left-color:var(--minor)!important; }
  .note { background:var(--soft); padding:12px 14px; border-left:4px solid var(--muted); }
  .issue { border:1px solid var(--line); border-left-width:8px; padding:18px; margin:24px 0; }
  .impact-critical { border-left-color:var(--critical); } .impact-serious { border-left-color:var(--serious); }
  .impact-moderate { border-left-color:var(--moderate); } .impact-minor { border-left-color:var(--minor); }
  .impact { font-weight:700; }
  .label { font-weight:700; margin:10px 0 2px; }
  .instances { padding-left:0; list-style:none; }
  .instance { border-top:1px solid var(--line); padding:14px 0; }
  .instance img { display:block; max-width:100%; border:1px solid var(--line); margin:8px 0; }
  pre { background:var(--soft); padding:10px; overflow-x:auto; white-space:pre-wrap; word-break:break-word; margin:4px 0; }
  code { font-family:ui-monospace,Menlo,Consolas,monospace; font-size:.88em; }
  .example { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; }
  .swatches { list-style:none; padding:0; margin:6px 0; }
  .swatches li { margin:4px 0; }
  .chip { display:inline-block; width:1.1em; height:1.1em; vertical-align:-0.2em; border:1px solid #767676; }
  .reasons { margin:2px 0 8px; }
  details summary { cursor:pointer; color:var(--link); text-decoration:underline; margin:8px 0; }
</style>
</head>
<body>
<a class="skip" href="#main">Skip to results</a>
<header>
  <h1>Accessibility report</h1>
  <p class="muted">${esc(r.pageTitle)}<br><a href="${esc(r.finalUrl)}">${esc(r.finalUrl)}</a><br>
  Scanned ${esc(new Date(r.scannedAt).toUTCString())} against WCAG 2.2 Level A and AA with axe-core ${esc(r.axeVersion)}.</p>
</header>
<main id="main">
  <h2>Summary</h2>
  <ul class="summary">
    <li class="s-critical"><span class="n">${byImpact("critical")}</span> critical problems</li>
    <li class="s-serious"><span class="n">${byImpact("serious")}</span> serious problems</li>
    <li class="s-moderate"><span class="n">${byImpact("moderate")}</span> moderate problems</li>
    <li class="s-minor"><span class="n">${byImpact("minor")}</span> minor problems</li>
  </ul>
  <p>${r.issues.length} rule${r.issues.length === 1 ? "" : "s"} failed across ${totalElements} element${totalElements === 1 ? "" : "s"}. ${r.passedRules} rules passed.</p>
  <p class="note"><strong>Automated testing finds only part of the picture.</strong> Tools like this catch roughly a third to a half of WCAG problems. Things like whether alt text is meaningful, keyboard-only use, and how the page sounds in a screen reader need a person to check.${
    r.needsReview.length ? ` This scan also flagged ${r.needsReview.length} rule${r.needsReview.length === 1 ? "" : "s"} for manual review (listed at the end).` : ""
  }</p>
  ${r.issues.map((iss, i) => issueHtml(iss, i + 1)).join("\n")}
  ${
    r.needsReview.length
      ? `<section aria-labelledby="review"><h2 id="review">Needs a person to check</h2>
          <p>The tool couldn't decide on these. Look at each one yourself.</p>
          <ul>${r.needsReview
            .map((n) => `<li><a href="${esc(n.helpUrl)}">${esc(n.title)}</a> (${n.count} element${n.count === 1 ? "" : "s"})</li>`)
            .join("")}</ul></section>`
      : ""
  }
</main>
</body>
</html>`;
}
