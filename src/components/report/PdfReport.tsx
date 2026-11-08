// The PDF accessibility report. Like <Report>, it's plain React with no
// browser-only code, so the website shows it AND the CLI renders it to an
// HTML file.

import type { PdfCheck, PdfReport as PdfReportData, PdfStatus } from "@/lib/pdf/checkPdf";

const STATUS: Record<PdfStatus, string> = {
  fail: "Fails",
  review: "Needs review",
  pass: "Passes",
  "not-applicable": "Nothing to check",
  blocked: "Can’t check without tags",
};
const ORDER: PdfStatus[] = ["fail", "review", "blocked", "pass", "not-applicable"];
const BASIS: Record<PdfCheck["basis"], string> = {
  WCAG: "",
  "PDF/UA": "PDF/UA requirement (the ISO standard for accessible PDF), not WCAG",
  "best-practice": "Best practice, not a WCAG requirement",
};

const size = (bytes: number) =>
  bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`;

function Check({ c }: { c: PdfCheck }) {
  const id = `pdf-${c.id}`;
  return (
    <section className={`issue pdf-check st-${c.status} ${c.status === "fail" ? `impact-${c.impact}` : ""}`} aria-labelledby={id}>
      <h3 id={id}>{c.title}</h3>
      <p className="pdf-status">
        <strong>{STATUS[c.status]}</strong>
        {c.status === "fail" && <> ({c.impact})</>}
      </p>
      <p>{c.result}</p>
      {c.findings.length > 0 && (
        <>
          <p className="label">Where:</p>
          <ul className="reasons">
            {c.findings.map((f, i) => (
              <li key={i}>
                {f.page ? <>Page {f.page}: </> : null}
                {f.where}
              </li>
            ))}
          </ul>
        </>
      )}
      {(c.status === "fail" || c.status === "review") && (
        <p>
          <span className="label">How to fix:</span> {c.fix}
        </p>
      )}
      <p className="muted small">
        {c.criteria.length > 0 &&
          c.criteria.map((sc, i) => (
            <span key={sc.num}>
              {i > 0 && ", "}
              WCAG <a href={sc.url}>{sc.num} {sc.name}</a> (Level {sc.level})
            </span>
          ))}
        {BASIS[c.basis]}
        {c.technique && (
          <>
            . W3C technique: <a href={c.technique.url}>{c.technique.id}: {c.technique.title}</a>
          </>
        )}
      </p>
    </section>
  );
}

export function PdfReport({ report: r }: { report: PdfReportData }) {
  const sorted = [...r.checks].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  const failing = r.checks.some((c) => c.basis === "WCAG" && c.status === "fail");
  const s = r.score;

  return (
    <article className="report">
      <header className="report-head">
        <h1>PDF accessibility report</h1>
        <p className="muted">
          <strong>{r.fileName}</strong> ({size(r.fileSize)}, {r.pages} page{r.pages === 1 ? "" : "s"}
          {r.pagesChecked < r.pages && `; first ${r.pagesChecked} checked`})
          <br />
          Title: {r.title ? `“${r.title}”` : "none"}. Language: {r.lang ?? "none"}. Tagged: {r.tagged ? "yes" : "no"}.
          {r.producer && <> Made with: {r.producer}.</>}
          {r.claimsPdfUa && <> The file says it follows PDF/UA (we don’t verify that claim).</>}
          <br />
          Checked {new Date(r.checkedAt).toUTCString()}, in your browser: the file was not uploaded.
        </p>
      </header>

      <h2>Result</h2>
      <p className={`verdict${failing ? " fails" : ""}`}>{r.verdict}</p>

      {s.value !== null && (
        <section className="score" aria-labelledby="pdf-score">
          <h2 id="pdf-score">Automated score</h2>
          <p className="score-value">
            <strong>{s.value}</strong> out of 100
          </p>
          <p>
            {s.rulesCounted - s.rulesFailed} of {s.rulesCounted} automated WCAG checks that applied passed, weighted by
            severity (critical 10, serious 7, moderate 3, minor 1), the same formula as for web pages.{" "}
            <strong>100 means no automated failures, not that the PDF is accessible.</strong>
          </p>
          {s.wins.length > 0 && (
            <>
              <h3>Biggest wins</h3>
              <ol className="wins">
                {s.wins.map((w) => (
                  <li key={w.ruleId}>
                    <a href={`#pdf-${w.ruleId}`}>{w.title}</a> ({w.impact}): <strong>+{w.points} points</strong>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}

      <h2>Automated checks ({r.checks.length})</h2>
      {sorted.map((c) => (
        <Check key={c.id} c={c} />
      ))}

      <h2>Check these yourself ({r.manual.length})</h2>
      <p>No software can judge these reliably. They need a person, ideally with a screen reader.</p>
      <ul className="manual">
        {r.manual.map((m) => (
          <li key={m.title}>
            <strong>{m.title}.</strong> {m.how}{" "}
            <span className="muted small">
              ({m.criteria.map((c) => `WCAG ${c.num}`).join(", ")})
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
