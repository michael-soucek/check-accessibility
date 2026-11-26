// The accessibility report, as React components.
// Used by the website (rendered in the browser) AND by the command-line
// tool (rendered to a static HTML file), so both always look the same.
//
// The report itself must be accessible: real heading levels, tables with
// header cells, text labels (never colour alone), alt text on screenshots.

import type { Instance, Issue, ScanReport } from "@/lib/runScan";
import { STATUS_LABEL, type CriterionResult, type CriterionStatus } from "@/lib/conformance";
import type { Score } from "@/lib/score";
import { criterionSlugFromUrl, criterionUrl, ruleUrl } from "@/lib/slugs";

// Our own explainer page for a criterion, or W3C's if the slug can't be worked out.
const criterionHref = (c: { num: string; understandingUrl: string }) => {
  const slug = criterionSlugFromUrl(c.num, c.understandingUrl);
  return slug ? criterionUrl(slug) : c.understandingUrl;
};

const STATUS_ORDER: CriterionStatus[] = ["fail", "review", "passed-automated", "not-present", "manual"];
const INSTANCES_SHOWN = 5;

const IMPACT_LABEL: Record<string, string> = {
  critical: "Critical: blocks some people completely",
  serious: "Serious: makes the page very hard to use",
  moderate: "Moderate: causes real difficulty",
  minor: "Minor: an annoyance",
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// A small colour sample. No text inside, so it can't fail contrast itself;
// the colour value is always written next to it.
function Chip({ color }: { color: string }) {
  return <span className="chip" style={{ background: color }} aria-hidden="true" />;
}

function InstanceItem({ inst, n, imageBase }: { inst: Instance; n: number; imageBase: string }) {
  const loc = inst.location;
  const c = inst.contrast;
  return (
    <li className="instance">
      <h5>Example {n}</h5>
      <p>
        <span className="label">Where:</span>{" "}
        {loc ? (
          <>
            In the <strong>{loc.region}</strong>
            {loc.nearestHeading && <>, under the heading “{loc.nearestHeading}”</>}
            {loc.text && <>. Element text: “{loc.text}”</>}.
          </>
        ) : (
          "Inside an iframe or shadow DOM, so it can't be located visually. Use the selector below."
        )}
      </p>
      {inst.screenshot && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageBase + inst.screenshot}
          alt="Screenshot of the page with this element outlined in red"
          // The real size lets the browser keep the space free while the image loads (no layout shift).
          width={inst.screenshotSize?.width}
          height={inst.screenshotSize?.height}
          loading="lazy"
        />
      )}
      <p className="label">Why this element failed:</p>
      {inst.reasons.problems.length > 0 && (
        <ul className="reasons">
          {inst.reasons.problems.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      )}
      {inst.reasons.anyOf.length > 0 && (
        <>
          <p>
            None of the accepted ways to pass are present. Doing <strong>any one</strong> of these would fix it:
          </p>
          <ul className="reasons">
            {inst.reasons.anyOf.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </>
      )}
      {c && (
        <div className="contrast">
          <p>
            Contrast is <strong>{c.ratio}:1</strong>. It needs at least <strong>{c.required}:1</strong>.
          </p>
          <ul className="swatches">
            <li>
              <Chip color={c.foreground} /> Current text <code>{c.foreground}</code> on <Chip color={c.background} />{" "}
              <code>{c.background}</code>: {c.ratio}:1 (fails)
            </li>
            {c.suggestion && (
              <li>
                <Chip color={c.suggestion} /> Suggested text <code>{c.suggestion}</code> on{" "}
                <Chip color={c.background} /> <code>{c.background}</code>: {c.suggestionRatio}:1 (passes)
              </li>
            )}
          </ul>
          <p>
            {c.suggestion ? (
              <>
                Change the text colour to <code>{c.suggestion}</code> (the closest colour that passes), or
                darken/lighten the background.
              </>
            ) : (
              "No text colour reaches the target on this background. Change the background colour instead."
            )}
          </p>
        </div>
      )}
      <p className="label">The element’s code:</p>
      <pre>
        <code>{inst.html}</code>
      </pre>
      <p>
        <span className="label">CSS selector</span> (paste into the browser DevTools search to jump to it):{" "}
        <code>{inst.selector}</code>
      </p>
    </li>
  );
}

function IssueSection({ issue, index, imageBase }: { issue: Issue; index: number; imageBase: string }) {
  const g = issue.guide;
  const shown = issue.instances.slice(0, INSTANCES_SHOWN);
  const rest = issue.instances.slice(INSTANCES_SHOWN);
  const headingId = `issue-${index}`;
  return (
    <section className={`issue impact-${issue.impact}`} aria-labelledby={headingId}>
      <h3 id={headingId}>
        {index}. {issue.title}
      </h3>
      {issue.criteria.length ? (
        <ul className="criteria-list">
          {issue.criteria.map((c) => (
            <li key={c.num}>
              Fails WCAG success criterion{" "}
              <a href={criterionHref(c)}>
                {c.num} {c.name}
              </a>{" "}
              (Level {c.level}; <a href={c.understandingUrl}>W3C: Understanding {c.num}</a>)
            </li>
          ))}
        </ul>
      ) : (
        <p className="bp">
          Best practice, not a WCAG requirement. Fixing it improves the experience, but it doesn’t affect
          conformance.
        </p>
      )}
      <p className="meta">
        <span className="impact">{IMPACT_LABEL[issue.impact] ?? issue.impact}</span> ·{" "}
        {plural(issue.instances.length, "element")} affected · axe rule <code>{issue.ruleId}</code>
      </p>
      <h4>Why it matters</h4>
      <p>{g?.why ?? "See the reference link below for details."}</p>
      <h4>How to fix it</h4>
      <p>{g?.fix ?? "Follow the reasons listed for each element below."}</p>
      {g?.before && g?.after && (
        <div className="example">
          <div>
            <p className="label">Before</p>
            <pre>
              <code>{g.before}</code>
            </pre>
          </div>
          <div>
            <p className="label">After</p>
            <pre>
              <code>{g.after}</code>
            </pre>
          </div>
        </div>
      )}
      <p>
        {g && (
          <>
            <a href={ruleUrl(issue.ruleId)}>Fix guide for {issue.ruleId}</a> ·{" "}
          </>
        )}
        <a href={issue.helpUrl}>Full reference for this rule (Deque University)</a>
      </p>
      <h4>Where it happens on this page</h4>
      <ol className="instances">
        {shown.map((inst, i) => (
          <InstanceItem key={i} inst={inst} n={i + 1} imageBase={imageBase} />
        ))}
      </ol>
      {rest.length > 0 && (
        <details>
          <summary>Show the other {plural(rest.length, "element")}</summary>
          <ol className="instances" start={INSTANCES_SHOWN + 1}>
            {rest.map((inst, i) => (
              <InstanceItem key={i} inst={inst} n={i + INSTANCES_SHOWN + 1} imageBase={imageBase} />
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

const OUTCOME_LABELS = [
  ["failed", "failed"],
  ["review", "needs review"],
  ["passed", "passed"],
  ["inapplicable", "nothing to test"],
] as const;

function CriteriaTables({ criteria }: { criteria: CriterionResult[] }) {
  const principles = [...new Set(criteria.map((c) => c.principle))];
  return (
    <>
      {principles.map((p) => (
        <div key={p}>
          <h3>{p}</h3>
          <div className="table-wrap">
            <table className="criteria">
              <thead>
                <tr>
                  <th scope="col">Success criterion</th>
                  <th scope="col">Level</th>
                  <th scope="col">Result</th>
                  <th scope="col">Automated rules</th>
                </tr>
              </thead>
              <tbody>
                {criteria
                  .filter((c) => c.principle === p)
                  .map((c) => {
                    // A rule can fail on some elements and pass on others.
                    // Show each rule once, with its worst outcome.
                    const seen = new Set<string>();
                    const rules: string[] = [];
                    for (const [outcome, label] of OUTCOME_LABELS)
                      for (const id of c.rules[outcome])
                        if (!seen.has(id)) {
                          seen.add(id);
                          rules.push(`${id} (${label})`);
                        }
                    return (
                      <tr key={c.num} className={`st-${c.status}`}>
                        <th scope="row">
                          <a href={criterionHref(c)}>
                            {c.num} {c.name}
                          </a>
                          <span className="sc-summary">{c.summary}</span>
                        </th>
                        <td>{c.level}</td>
                        <td className="status">{STATUS_LABEL[c.status]}</td>
                        <td>
                          {rules.length ? (
                            rules.map((r) => (
                              <span key={r}>
                                <code>{r}</code>{" "}
                              </span>
                            ))
                          ) : (
                            <>
                              None. <a href={c.howToMeetUrl}>How to test it</a>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}

const WINS_SHOWN = 5;

// The 0-100 automated score, how it was calculated, and which fixes raise it most.
function ScoreBlock({ score: s, issueIndex }: { score: Score; issueIndex: Map<string, number> }) {
  if (s.value === null) {
    return <p className="score-note">No automated rule found anything to test on this page, so there is no score.</p>;
  }
  return (
    <section className="score" aria-labelledby="score-heading">
      <h2 id="score-heading">Automated score</h2>
      <p className="score-value">
        <strong>{s.value}</strong> out of 100
      </p>
      <p>
        {s.rulesCounted - s.rulesFailed} of {plural(s.rulesCounted, "automated WCAG rule")} that applied to this
        page passed. Each rule counts once, weighted by severity (critical 10, serious 7, moderate 3, minor 1).{" "}
        <strong>100 means no automated failures, not that the page is accessible.</strong>
      </p>
      {s.wins.length > 0 && (
        <>
          <h3>Biggest wins</h3>
          <ol className="wins">
            {s.wins.slice(0, WINS_SHOWN).map((w) => {
              const n = issueIndex.get(w.ruleId);
              return (
                <li key={w.ruleId}>
                  {n ? <a href={`#issue-${n}`}>{w.title}</a> : w.title} ({plural(w.elements, "element")}, {w.impact}
                  ): <strong>+{w.points} points</strong>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

export function Report({ report: r, imageBase = "" }: { report: ScanReport; imageBase?: string }) {
  const wcagIssues = r.issues.filter((i) => !i.bestPractice);
  const bpIssues = r.issues.filter((i) => i.bestPractice);
  const target = `WCAG ${r.target.version} Level ${r.target.level}`;
  const failing = r.criteria.filter((c) => c.status === "fail").length;
  const automatable = r.criteria.filter((c) => c.status !== "manual").length;

  return (
    <article className="report">
      <header className="report-head">
        <h1>Accessibility report</h1>
        <p className="muted">
          {r.pageTitle}
          <br />
          <a href={r.finalUrl}>{r.finalUrl}</a>
          <br />
          Tested against <strong>{target}</strong> (all Level {r.levels.map((l) => l.level).join(" + ")} success
          criteria) on {new Date(r.scannedAt).toUTCString()}.
          <br />
          Engine: axe-core {r.axeVersion}, {r.rulesRun} rules. Criteria data:{" "}
          <a href={r.wcagSource.url}>W3C WCAG 2.2 data</a>, fetched {r.wcagSource.fetched}.
        </p>
      </header>

      <h2>Result</h2>
      <p className={`verdict${failing ? " fails" : ""}`}>{r.verdict}</p>

      {r.score && <ScoreBlock score={r.score} issueIndex={new Map(wcagIssues.map((iss, i) => [iss.ruleId, i + 1]))} />}

      {r.warnings?.length > 0 && (
        <div className="warnings">
          <p className="label">Please note</p>
          <ul>
            {r.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Scrolls sideways on narrow phones, so keyboard users must be able to reach it. */}
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Success criteria by level and result">
        <table>
          <caption>Success criteria by level and result</caption>
          <thead>
            <tr>
              <th scope="col">Level</th>
              {STATUS_ORDER.map((s) => (
                <th scope="col" key={s}>
                  {STATUS_LABEL[s]}
                </th>
              ))}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {r.levels.map((l) => (
              <tr key={l.level}>
                <th scope="row">Level {l.level}</th>
                {STATUS_ORDER.map((s) => (
                  <td key={s}>{l[s]}</td>
                ))}
                <td>{l.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="note">
        <strong>What automated testing can and can’t tell you.</strong> Of the {r.criteria.length} success
        criteria in {target}, only {automatable} can be partly tested by a machine. A machine can prove a failure,
        but it can’t prove a pass: it can’t judge whether alt text is meaningful, whether the page works
        with only a keyboard, or how it sounds in a screen reader. Every criterion marked “manual” or
        “verify manually” below needs a person to check.
      </p>

      <h2>Problems found ({wcagIssues.length})</h2>
      {wcagIssues.length ? (
        wcagIssues.map((iss, i) => <IssueSection key={iss.ruleId} issue={iss} index={i + 1} imageBase={imageBase} />)
      ) : (
        <p>No automated WCAG failures were found.</p>
      )}

      {bpIssues.length > 0 && (
        <>
          <h2>Best-practice suggestions ({bpIssues.length})</h2>
          <p>
            These are not WCAG requirements and don’t affect the result above, but fixing them helps people
            using assistive technology.
          </p>
          {bpIssues.map((iss, i) => (
            <IssueSection key={iss.ruleId} issue={iss} index={wcagIssues.length + i + 1} imageBase={imageBase} />
          ))}
        </>
      )}

      {r.needsReview.length > 0 && (
        <>
          <h2>Needs a person to check</h2>
          <p>
            Automated rules found these elements but couldn’t decide whether they pass. Look at each one
            yourself.
          </p>
          <ul>
            {r.needsReview.map((n) => (
              <li key={n.ruleId}>
                <a href={n.helpUrl}>{n.title}</a> ({plural(n.count, "element")}
                {n.criteria.length > 0 && `, WCAG ${n.criteria.join(", ")}`})
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Every success criterion in {target}</h2>
      <p>
        All {r.criteria.length} criteria, with what automated testing found for each. Criterion names link to
        W3C’s “Understanding” page.
      </p>
      <CriteriaTables criteria={r.criteria} />
    </article>
  );
}
