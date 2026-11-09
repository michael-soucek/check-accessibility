// The site report: one page that sums up a site scan, linking to each page's
// full report. Plain React (no browser-only code), like <Report>.

import type { SiteSummary, SitePage } from "@/lib/siteReport";
import type { ScanOptions } from "@/lib/runScan";

const IMPACT: Record<string, string> = {
  critical: "Critical",
  serious: "Serious",
  moderate: "Moderate",
  minor: "Minor",
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Many sites give every page the same <title>, so always add the path.
function shortLabel(title: string, url: string) {
  let path = url;
  try {
    const u = new URL(url);
    path = u.pathname + u.search;
  } catch {}
  return title ? `${title} (${path})` : path;
}

function pageLabel(p: SitePage) {
  const path = (() => {
    try {
      const u = new URL(p.report?.finalUrl ?? p.url);
      return u.pathname + u.search;
    } catch {
      return p.url;
    }
  })();
  return p.report?.pageTitle ? `${p.report.pageTitle} (${path})` : path;
}

export function SiteReport({
  startUrl,
  options,
  createdAt,
  pages,
  summary: s,
}: {
  startUrl: string;
  options: ScanOptions;
  createdAt: number;
  pages: SitePage[];
  summary: SiteSummary;
}) {
  const target = `WCAG ${options.version} Level ${options.level}`;
  const wcag = s.issues.filter((i) => !i.bestPractice);
  const bp = s.issues.filter((i) => i.bestPractice);
  const everywhere = wcag.filter((i) => i.everywhere);

  return (
    <article className="report">
      <header className="report-head">
        <h1>Site accessibility report</h1>
        <p className="muted">
          <a href={startUrl}>{startUrl}</a>
          <br />
          {plural(pages.length, "page")} checked against <strong>{target}</strong>, started{" "}
          {new Date(createdAt).toUTCString()}.
        </p>
      </header>

      <h2>Result</h2>
      <p className={`verdict${s.pagesFailing ? " fails" : ""}`}>{s.verdict}</p>

      {s.averageScore !== null && (
        <section className="score" aria-labelledby="site-score">
          <h2 id="site-score">Automated score</h2>
          <p className="score-value">
            <strong>{s.averageScore}</strong> out of 100 on average
          </p>
          <p>
            Lowest page: {s.lowestScore}. Each page is scored the same way as a single-page scan.{" "}
            <strong>100 means no automated failures, not that the site is accessible.</strong>
          </p>
        </section>
      )}

      <p className="note">
        <strong>This is a sample, not the whole site.</strong> We checked the start page plus {plural(pages.length - 1, "other page")}, picked so they cover as many different kinds of page as possible (W3C’s
        evaluation method recommends the same). Problems on these pages are very likely repeated on similar pages
        elsewhere on the site.
      </p>

      {everywhere.length > 0 && (
        <>
          <h2>Fix once, fixed everywhere ({everywhere.length})</h2>
          <p>
            These problems appear on <strong>every</strong> page we checked, so they’re almost certainly in a shared
            part of the site: the header, menu, footer or page template. One fix there removes them from every page.
          </p>
          <ul>
            {everywhere.map((i) => (
              <li key={i.ruleId}>
                <a href={`#site-${i.ruleId}`}>{i.title}</a> ({IMPACT[i.impact]})
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Problems across the site ({wcag.length})</h2>
      {wcag.length === 0 ? (
        <p>No automated WCAG failures on the pages checked.</p>
      ) : (
        <>
          <p>Worst first: severity times the number of pages affected. Each links to the full details on that page.</p>
          {wcag.map((i) => (
            <SiteIssueBlock key={i.ruleId} issue={i} scanned={s.scanned} />
          ))}
        </>
      )}

      {bp.length > 0 && (
        <>
          <h2>Best-practice suggestions ({bp.length})</h2>
          <p>Not WCAG requirements, and they don’t affect the result.</p>
          {bp.map((i) => (
            <SiteIssueBlock key={i.ruleId} issue={i} scanned={s.scanned} />
          ))}
        </>
      )}

      <h2>Pages checked ({pages.length})</h2>
      <div className="table-wrap">
        <table>
          <caption>Every page in this site scan, with its own report</caption>
          <thead>
            <tr>
              <th scope="col">Page</th>
              <th scope="col">Score</th>
              <th scope="col">Problems</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={p.scanId}>
                <th scope="row">
                  <a href={`/scans/${p.scanId}`}>{pageLabel(p)}</a>
                </th>
                <td>{p.report?.score?.value ?? "–"}</td>
                <td>
                  {p.status === "done" && p.report
                    ? plural(p.report.issues.filter((i) => !i.bestPractice).length, "problem")
                    : p.status === "error"
                      ? `Couldn’t scan: ${p.error ?? "unknown error"}`
                      : "Not finished"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function SiteIssueBlock({ issue: i, scanned }: { issue: SiteSummary["issues"][number]; scanned: number }) {
  return (
    <section className={`issue impact-${i.impact}`} aria-labelledby={`site-${i.ruleId}`}>
      <h3 id={`site-${i.ruleId}`}>{i.title}</h3>
      <p className="meta">
        <span className="impact">{IMPACT[i.impact]}</span> · on {i.pages.length} of {scanned} pages
        {i.everywhere && " (every page)"} · {plural(i.elements, "element")} in total · axe rule <code>{i.ruleId}</code>
      </p>
      {i.criteria.length > 0 && (
        <p>
          Fails WCAG{" "}
          {i.criteria.map((c, n) => (
            <span key={c.num}>
              {n > 0 && ", "}
              <a href={c.understandingUrl}>
                {c.num} {c.name}
              </a>{" "}
              (Level {c.level})
            </span>
          ))}
        </p>
      )}
      <p className="label">Where:</p>
      <ul className="reasons">
        {i.pages.map((p) => (
          <li key={p.scanId}>
            <a href={`/scans/${p.scanId}#issue-${p.anchor}`}>{shortLabel(p.title, p.url)}</a> ({plural(p.elements, "element")})
          </li>
        ))}
      </ul>
    </section>
  );
}
