// Turns a ScanReport into a self-contained HTML page.
// The report itself must be accessible: real headings, a skip link,
// text labels (never colour alone), alt text on every screenshot,
// and good contrast. We scan our own report in the tests.

import type { Instance, Issue, ScanReport } from "./runScan.js";
import { STATUS_LABEL, type CriterionResult, type CriterionStatus } from "./conformance.js";

const STATUS_ORDER: CriterionStatus[] = ["fail", "review", "passed-automated", "not-present", "manual"];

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
    <h5>Example ${n}</h5>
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

  const criteria = issue.criteria.length
    ? `<ul class="criteria-list">${issue.criteria
        .map(
          (c) =>
            `<li>Fails WCAG success criterion <a href="${esc(c.understandingUrl)}">${esc(c.num)} ${esc(c.name)}</a> (Level ${esc(c.level)})</li>`,
        )
        .join("")}</ul>`
    : `<p class="bp">Best practice, not a WCAG requirement. Fixing it improves the experience, but it doesn't affect conformance.</p>`;

  return `<section class="issue impact-${esc(issue.impact)}" aria-labelledby="issue-${index}">
    <h3 id="issue-${index}">${index}. ${esc(issue.title)}</h3>
    ${criteria}
    <p class="meta">
      <span class="impact">${esc(IMPACT_LABEL[issue.impact] ?? issue.impact)}</span>
      · ${count} element${count === 1 ? "" : "s"} affected
      · axe rule <code>${esc(issue.ruleId)}</code>
    </p>
    <h4>Why it matters</h4>
    <p>${esc(g?.why ?? "See the reference link below for details.")}</p>
    <h4>How to fix it</h4>
    <p>${esc(g?.fix ?? "Follow the reasons listed for each element below.")}</p>
    ${example}
    <p><a href="${esc(issue.helpUrl)}">Full reference for this rule (Deque University)</a></p>
    <h4>Where it happens on this page</h4>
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

// The per-level table: one row per level (A, AA, AAA), one column per status.
function levelTable(r: ScanReport): string {
  return `<table>
    <caption>Success criteria by level and result</caption>
    <thead><tr><th scope="col">Level</th>${STATUS_ORDER.map((s) => `<th scope="col">${esc(STATUS_LABEL[s])}</th>`).join("")}<th scope="col">Total</th></tr></thead>
    <tbody>${r.levels
      .map(
        (l) =>
          `<tr><th scope="row">Level ${l.level}</th>${STATUS_ORDER.map((s) => `<td>${l[s]}</td>`).join("")}<td>${l.total}</td></tr>`,
      )
      .join("")}</tbody>
  </table>`;
}

// Every success criterion in scope, grouped by WCAG principle.
function criteriaSection(criteria: CriterionResult[]): string {
  const principles = [...new Set(criteria.map((c) => c.principle))];
  return principles
    .map((p) => {
      const rows = criteria
        .filter((c) => c.principle === p)
        .map((c) => {
          // A rule can fail on some elements and pass on others (e.g. some images
          // have alt text, some don't). Show each rule once, with its worst outcome.
          const seen = new Set<string>();
          const rules: string[] = [];
          for (const [outcome, label] of [
            ["failed", "failed"],
            ["review", "needs review"],
            ["passed", "passed"],
            ["inapplicable", "nothing to test"],
          ] as const) {
            for (const id of c.rules[outcome]) {
              if (seen.has(id)) continue;
              seen.add(id);
              rules.push(`${id} (${label})`);
            }
          }
          return `<tr class="st-${c.status}">
            <th scope="row"><a href="${esc(c.understandingUrl)}">${esc(c.num)} ${esc(c.name)}</a><span class="sc-summary">${esc(c.summary)}</span></th>
            <td>${esc(c.level)}</td>
            <td class="status">${esc(STATUS_LABEL[c.status])}</td>
            <td>${rules.length ? rules.map((id) => `<code>${esc(id)}</code>`).join(" ") : "None. <a href=\"" + esc(c.howToMeetUrl) + "\">How to test it</a>"}</td>
          </tr>`;
        })
        .join("");
      return `<h3>${esc(p)}</h3>
        <table class="criteria">
          <thead><tr><th scope="col">Success criterion</th><th scope="col">Level</th><th scope="col">Result</th><th scope="col">Automated rules</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    })
    .join("");
}

export function reportHtml(r: ScanReport): string {
  const wcagIssues = r.issues.filter((i) => !i.bestPractice);
  const bpIssues = r.issues.filter((i) => i.bestPractice);
  const target = `WCAG ${r.target.version} Level ${r.target.level}`;
  const levelsIncluded = r.levels.map((l) => l.level).join(" + ");
  const failing = r.criteria.filter((c) => c.status === "fail").length;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accessibility report: ${esc(r.pageTitle || r.finalUrl)}</title>
<style>
  :root { --ink:#1a1a1a; --muted:#4a4a4a; --line:#d0d0d0; --bg:#ffffff; --soft:#f4f4f2; --link:#0a4cb5;
          --critical:#a9001f; --serious:#8a3a00; --moderate:#664f00; --minor:#395477; }
  * { box-sizing:border-box; }
  body { margin:0; font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif; color:var(--ink); background:var(--bg); }
  a { color:var(--link); }
  a:focus-visible, summary:focus-visible { outline:3px solid var(--link); outline-offset:2px; }
  .skip { position:absolute; left:-9999px; } .skip:focus { left:16px; top:16px; background:#fff; padding:8px; z-index:1; }
  header, main { max-width:960px; margin:0 auto; padding:24px 16px; }
  header { border-bottom:1px solid var(--line); }
  h1 { font-size:1.6rem; margin:0 0 4px; } h2 { font-size:1.4rem; margin:36px 0 8px; }
  h3 { font-size:1.2rem; margin:24px 0 6px; } h4 { font-size:1rem; margin:18px 0 4px; } h5 { font-size:.95rem; margin:0 0 6px; }
  .issue h3 { margin-top:0; }
  .muted, .meta { color:var(--muted); }
  .verdict { font-size:1.15rem; font-weight:600; border:2px solid var(--ink); padding:14px 16px; }
  .verdict.fails { border-color:var(--critical); }
  table { border-collapse:collapse; width:100%; margin:12px 0; font-size:.92rem; }
  caption { text-align:left; font-weight:700; padding:4px 0; }
  th, td { border:1px solid var(--line); padding:6px 8px; text-align:left; vertical-align:top; }
  thead th { background:var(--soft); }
  .criteria th[scope=row] { font-weight:600; width:45%; }
  .sc-summary { display:block; font-weight:400; color:var(--muted); font-size:.88em; margin-top:2px; }
  .st-fail .status { font-weight:700; color:var(--critical); }
  .st-review .status { font-weight:700; color:var(--serious); }
  .criteria-list { margin:4px 0; padding-left:20px; font-weight:600; }
  .bp { font-weight:600; color:var(--muted); }
  .table-wrap { overflow-x:auto; }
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
  Tested against <strong>${esc(target)}</strong> (all Level ${esc(levelsIncluded)} success criteria) on ${esc(new Date(r.scannedAt).toUTCString())}.<br>
  Engine: axe-core ${esc(r.axeVersion)}, ${r.rulesRun} rules. Criteria data: <a href="${esc(r.wcagSource.url)}">W3C WCAG 2.2 data</a>, fetched ${esc(r.wcagSource.fetched)}.</p>
</header>
<main id="main">
  <h2>Result</h2>
  <p class="verdict${failing ? " fails" : ""}">${esc(r.verdict)}</p>
  <div class="table-wrap">${levelTable(r)}</div>
  <p class="note"><strong>What automated testing can and can't tell you.</strong> Of the ${r.criteria.length} success criteria in ${esc(target)}, only ${r.criteria.filter((c) => c.status !== "manual").length} can be partly tested by a machine. A machine can prove a failure, but it can't prove a pass: it can't judge whether alt text is meaningful, whether the page works with only a keyboard, or how it sounds in a screen reader. Every criterion marked "manual" or "verify manually" below needs a person to check.</p>

  <h2>Problems found (${wcagIssues.length})</h2>
  ${wcagIssues.length ? wcagIssues.map((iss, i) => issueHtml(iss, i + 1)).join("\n") : "<p>No automated WCAG failures were found.</p>"}

  ${
    bpIssues.length
      ? `<h2>Best-practice suggestions (${bpIssues.length})</h2>
         <p>These are not WCAG requirements and don't affect the result above, but fixing them helps people using assistive technology.</p>
         ${bpIssues.map((iss, i) => issueHtml(iss, wcagIssues.length + i + 1)).join("\n")}`
      : ""
  }

  ${
    r.needsReview.length
      ? `<h2 id="review">Needs a person to check</h2>
          <p>Automated rules found these elements but couldn't decide whether they pass. Look at each one yourself.</p>
          <ul>${r.needsReview
            .map(
              (n) =>
                `<li><a href="${esc(n.helpUrl)}">${esc(n.title)}</a> (${n.count} element${n.count === 1 ? "" : "s"}${n.criteria.length ? `, WCAG ${n.criteria.map(esc).join(", ")}` : ""})</li>`,
            )
            .join("")}</ul>`
      : ""
  }

  <h2>Every success criterion in ${esc(target)}</h2>
  <p>All ${r.criteria.length} criteria, with what automated testing found for each. Criterion names link to W3C's "Understanding" page.</p>
  <div class="table-wrap">${criteriaSection(r.criteria)}</div>
</main>
</body>
</html>`;
}
