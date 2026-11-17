// The result for one page: score, verdict, then every problem with where it
// is, why it matters, how to fix it, and a button that points at it.

import { useState, type RefObject } from "react";
import type { Instance, Issue, ScanReport } from "@/lib/runScan";
import { criterionSlugFromUrl, criterionUrl, ruleUrl } from "@/lib/slugs";
import { summaryText } from "../../lib/summary";
import { CheckError, highlight } from "../../lib/scan";

const IMPACTS = ["critical", "serious", "moderate", "minor"] as const;
const IMPACT_LABEL: Record<string, string> = {
  critical: "Critical",
  serious: "Serious",
  moderate: "Moderate",
  minor: "Minor",
};
const IMPACT_MEANS: Record<string, string> = {
  critical: "blocks some people completely",
  serious: "makes the page very hard to use",
  moderate: "causes real difficulty",
  minor: "an annoyance",
};
const SHOWN = 8; // examples shown per problem before "show all"

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const criterionHref = (c: { num: string; understandingUrl: string }) => {
  const slug = criterionSlugFromUrl(c.num, c.understandingUrl);
  return slug ? criterionUrl(slug) : c.understandingUrl;
};
const ext = { target: "_blank", rel: "noreferrer" } as const;

type Props = {
  report: ScanReport;
  tabId: number;
  stale: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAnnounce: (s: string) => void;
};

export function Results({ report: r, tabId, stale, headingRef, onAnnounce }: Props) {
  const wcag = r.issues.filter((i) => !i.bestPractice);
  const bp = r.issues.filter((i) => i.bestPractice);
  const counts = IMPACTS.map((imp) => ({ imp, n: wcag.filter((i) => i.impact === imp).length })).filter((x) => x.n);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(summaryText(r));
    setCopied(true);
    onAnnounce("Summary copied to the clipboard.");
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="results" aria-labelledby="results-h">
      <h1 id="results-h" tabIndex={-1} ref={headingRef}>
        Results
      </h1>
      <p className="page-name">
        <strong>{r.pageTitle || "Untitled page"}</strong>
        <span className="url">{r.finalUrl}</span>
        <span className="small">
          Checked {new Date(r.scannedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · WCAG{" "}
          {r.target.version} Level {r.target.level} · axe-core {r.axeVersion}
        </span>
      </p>

      <div className="scorecard">
        <p className="score">
          {r.score.value === null ? (
            <span className="score-none">No score</span>
          ) : (
            <>
              <span className="score-num">{r.score.value}</span>
              <span className="score-of">/100</span>
            </>
          )}
          <span className="score-label">Automated score</span>
        </p>
        <div>
          <p className={`verdict${wcag.length ? " fails" : ""}`}>{r.verdict}</p>
          {counts.length > 0 && (
            <ul className="counts" aria-label="Problems by severity">
              {counts.map(({ imp, n }) => (
                <li key={imp} className={`sev sev-${imp}`}>
                  {n} {IMPACT_LABEL[imp].toLowerCase()}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="small">
        The score counts automated checks only: 100 means no automated failures, not “fully accessible”.{" "}
        <a href="https://checkaccessibility.org/methodology" {...ext}>
          How it’s calculated
        </a>
      </p>

      {r.warnings.length > 0 && (
        <div className="notice info">
          {r.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      )}

      <div className="actions">
        <button type="button" onClick={() => void import("../../lib/download").then((m) => m.downloadReport(r))}>
          Download full report
        </button>
        <button type="button" onClick={copy}>
          {copied ? "Copied" : "Copy summary"}
        </button>
      </div>

      <h2>
        Problems <span className="count">({wcag.length})</span>
      </h2>
      {wcag.length ? (
        <ol className="issues">
          {wcag.map((iss, i) => (
            <IssueItem key={iss.ruleId} issue={iss} n={i + 1} tabId={tabId} stale={stale} onAnnounce={onAnnounce} />
          ))}
        </ol>
      ) : (
        <p className="good">
          No automated WCAG failures on this page. That’s a great start; now test it with a keyboard and a
          screen reader, which no automated tool can do for you.
        </p>
      )}

      {bp.length > 0 && (
        <>
          <h2>
            Best-practice suggestions <span className="count">({bp.length})</span>
          </h2>
          <p className="small">Not WCAG requirements, and they don’t affect the result, but fixing them helps.</p>
          <ol className="issues" start={wcag.length + 1}>
            {bp.map((iss, i) => (
              <IssueItem
                key={iss.ruleId}
                issue={iss}
                n={wcag.length + i + 1}
                tabId={tabId}
                stale={stale}
                onAnnounce={onAnnounce}
              />
            ))}
          </ol>
        </>
      )}

      {r.needsReview.length > 0 && (
        <>
          <h2>
            Needs a person to check <span className="count">({r.needsReview.length})</span>
          </h2>
          <p className="small">The rules found these but couldn’t decide whether they pass. Look at each one yourself.</p>
          <ul className="review">
            {r.needsReview.map((n) => (
              <li key={n.ruleId}>
                <a href={n.helpUrl} {...ext}>
                  {n.title}
                </a>{" "}
                <span className="small">
                  ({plural(n.count, "element")}
                  {n.criteria.length > 0 && `, WCAG ${n.criteria.join(", ")}`})
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function IssueItem({
  issue: iss,
  n,
  tabId,
  stale,
  onAnnounce,
}: {
  issue: Issue;
  n: number;
  tabId: number;
  stale: boolean;
  onAnnounce: (s: string) => void;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? iss.instances : iss.instances.slice(0, SHOWN);
  return (
    <li className="issue">
      <details>
        <summary>
          <span className="issue-title">{iss.title}</span>
          <span className="issue-meta">
            <span className={`sev sev-${iss.impact}`}>{IMPACT_LABEL[iss.impact] ?? iss.impact}</span>
            {plural(iss.instances.length, "element")}
          </span>
        </summary>
        <div className="issue-body">
          <p className="small">
            {IMPACT_LABEL[iss.impact]}: {IMPACT_MEANS[iss.impact]}.{" "}
            {iss.criteria.length > 0 ? (
              <>
                WCAG{" "}
                {iss.criteria.map((c, i) => (
                  <span key={c.num}>
                    {i > 0 && ", "}
                    <a href={criterionHref(c)} {...ext}>
                      {c.num} {c.name}
                    </a>{" "}
                    (Level {c.level})
                  </span>
                ))}
                .
              </>
            ) : (
              "Best practice, not a WCAG requirement."
            )}
          </p>
          {iss.guide ? (
            <>
              <h3>Why it matters</h3>
              <p>{iss.guide.why}</p>
              <h3>How to fix it</h3>
              <p>{iss.guide.fix}</p>
              {iss.guide.before && iss.guide.after && (
                <div className="example">
                  <p className="label">Before</p>
                  <pre>
                    <code>{iss.guide.before}</code>
                  </pre>
                  <p className="label">After</p>
                  <pre>
                    <code>{iss.guide.after}</code>
                  </pre>
                </div>
              )}
            </>
          ) : null}
          <p className="small">
            <a href={ruleUrl(iss.ruleId)} {...ext}>
              Full fix guide
            </a>{" "}
            ·{" "}
            <a href={iss.helpUrl} {...ext}>
              Deque reference
            </a>
          </p>

          <h3>Where on the page</h3>
          <ol className="instances">
            {shown.map((inst, i) => (
              <InstanceItem
                key={inst.selector + i}
                inst={inst}
                label={`${n}.${i + 1} ${iss.title}`}
                tabId={tabId}
                stale={stale}
                onAnnounce={onAnnounce}
              />
            ))}
          </ol>
          {iss.instances.length > SHOWN && (
            <button type="button" className="link" onClick={() => setAll(!all)} aria-expanded={all}>
              {all ? "Show fewer" : `Show all ${iss.instances.length}`}
            </button>
          )}
        </div>
      </details>
    </li>
  );
}

function InstanceItem({
  inst,
  label,
  tabId,
  stale,
  onAnnounce,
}: {
  inst: Instance;
  label: string;
  tabId: number;
  stale: boolean;
  onAnnounce: (s: string) => void;
}) {
  const [note, setNote] = useState("");
  const loc = inst.location;
  const c = inst.contrast;

  const say = (s: string) => {
    setNote(s);
    onAnnounce(s);
  };
  const show = async () => {
    try {
      const res = await highlight(tabId, inst.selector, label);
      if (res === "shown") say("Outlined on the page.");
      else if (res === "hidden") say("This element is hidden right now (zero size), so it can’t be outlined. Use the selector.");
      else say(stale ? "Not found: the page changed since the check. Check again." : "Not found on the page any more. Check again.");
    } catch (e) {
      say(e instanceof CheckError ? e.message : String(e));
    }
  };
  const copySel = async () => {
    await navigator.clipboard.writeText(inst.selector);
    say("Selector copied. Paste it into the DevTools Elements search (Ctrl/Cmd+F) to find the element.");
  };

  return (
    <li className="instance">
      <p>
        {loc ? (
          <>
            In the <strong>{loc.region}</strong>
            {loc.nearestHeading && <>, under “{loc.nearestHeading}”</>}
            {loc.text && (
              <>
                : <q>{loc.text}</q>
              </>
            )}
          </>
        ) : (
          "Location unknown"
        )}
      </p>
      {(inst.reasons.problems.length > 0 || inst.reasons.anyOf.length > 0) && (
        <ul className="reasons">
          {inst.reasons.problems.map((w) => (
            <li key={w}>{w}</li>
          ))}
          {inst.reasons.anyOf.length > 0 && (
            <li>
              None of these is true yet; making any one true fixes it:
              <ul>
                {inst.reasons.anyOf.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </li>
          )}
        </ul>
      )}
      {c && (
        <p className="contrast">
          <span className="chip" style={{ background: c.foreground }} aria-hidden="true" />
          Text {c.foreground} on <span className="chip" style={{ background: c.background }} aria-hidden="true" />
          {c.background}: <strong>{c.ratio}:1</strong>, needs {c.required}:1.
          {c.suggestion && (
            <>
              {" "}
              Try <span className="chip" style={{ background: c.suggestion }} aria-hidden="true" />
              <code>{c.suggestion}</code> ({c.suggestionRatio}:1).
            </>
          )}
        </p>
      )}
      <details className="code">
        <summary>Code</summary>
        <pre>
          <code>{inst.html}</code>
        </pre>
        <p className="small">
          Selector: <code>{inst.selector}</code>
        </p>
      </details>
      <div className="inst-actions">
        <button type="button" onClick={show}>
          Show on page
        </button>
        <button type="button" onClick={copySel}>
          Copy selector
        </button>
      </div>
      {note && <p className="small note">{note}</p>}
    </li>
  );
}
