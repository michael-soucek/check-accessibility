// /wcag/<num>-<w3c id>: one page per WCAG success criterion, from W3C's own
// data (src/data/wcag-criteria.json), our manual test steps, and the axe
// rules that can test it.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/JsonLd";
import { CRITERION_PAGES, criterionPage, shorten } from "@/lib/content";
import { firstFit, pageMeta } from "@/lib/meta";

export const dynamicParams = false;

export function generateStaticParams() {
  return CRITERION_PAGES.map((c) => ({ criterion: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/wcag/[criterion]">): Promise<Metadata> {
  const c = criterionPage((await params).criterion);
  if (!c) return {};
  return pageMeta({
    title: firstFit(
      `WCAG ${c.num} ${c.name} (Level ${c.level}): Meaning and How to Test`,
      `WCAG ${c.num} ${c.name} (Level ${c.level}): How to Test`,
      `WCAG ${c.num} ${c.name}: Meaning and How to Test`,
      `WCAG ${c.num} ${c.name} (Level ${c.level})`,
      `WCAG ${c.num} ${c.name}`,
      `WCAG ${c.num} ${c.name.replace(/ \(.*\)$/, "")}`, // "(Prerecorded)" etc.
    ),
    description: shorten(
      `${c.obsolete ? "Removed in WCAG 2.2. " : ""}WCAG ${c.num} ${c.name}, Level ${c.level}: what it requires, how to check it by hand, and ${c.rules.length ? "which parts an automated test can catch" : "why an automated test can’t check it"}.`,
    ),
    path: `/wcag/${c.slug}`,
    absolute: true,
  });
}

export default async function CriterionPage({ params }: PageProps<"/wcag/[criterion]">) {
  const c = criterionPage((await params).criterion);
  if (!c) notFound();
  const i = CRITERION_PAGES.indexOf(c);
  const prev = CRITERION_PAGES[i - 1];
  const next = CRITERION_PAGES[i + 1];
  const truncated = /[:,]$/.test(c.summary); // W3C's summary is the opening sentence; lists of exceptions follow

  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "WCAG criteria", path: "/wcag" },
          { name: c.num, path: `/wcag/${c.slug}` },
        ]}
      />
      <h1>
        {c.num} {c.name}
      </h1>
      <ul className="facts-inline">
        <li>
          <strong>Level {c.level}</strong>
        </li>
        <li>
          {c.obsolete ? "In WCAG 2.0 and 2.1; removed in 2.2" : `In WCAG ${c.versions.join(", ")}`}
          {!c.obsolete && c.versions[0] !== "2.0" && ` (new in ${c.versions[0]})`}
        </li>
        <li>
          {c.principle} › {c.guideline}
        </li>
      </ul>

      {c.num === "3.1.6" && (
        <p className="note">
          Looking for how to say “WCAG”? Most people say “wuh-kag”; others spell out W-C-A-G.{" "}
          <Link href="/wcag#how-to-pronounce-wcag">More about WCAG</Link>. This page is about the success criterion
          named Pronunciation.
        </p>
      )}

      <h2>What WCAG says</h2>
      <blockquote cite={c.understandingUrl}>
        <p>
          {truncated ? c.summary.replace(/[:,]$/, "…") : c.summary}
        </p>
      </blockquote>
      <p className="muted">
        {truncated ? "The opening of the criterion, quoted from W3C. The full text, with its list of exceptions, is in " : "Quoted from W3C. More in "}
        <a href={c.understandingUrl}>W3C’s Understanding {c.num}</a>.
      </p>
      {c.obsolete && (
        <p>
          W3C removed this criterion in WCAG 2.2 and, in its 2023 errata, says it should be treated as always satisfied
          for HTML content in WCAG 2.0 and 2.1.
        </p>
      )}
      {c.level === "AA" && (
        <p>Level AA is the level most laws and contracts point to (the ADA rule, the European Accessibility Act).</p>
      )}
      {c.level === "AAA" && <p>Level AAA is the highest level. W3C doesn’t recommend requiring it as a general policy for entire sites, because some content can’t meet every AAA criterion.</p>}

      {c.manual && (
        <>
          <h2>How to check it yourself</h2>
          {c.manual.onlyIf && <p>This only applies if {c.manual.onlyIf}.</p>}
          <ol>
            {c.manual.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {["1.4.3", "1.4.6", "1.4.11"].includes(c.num) && (
            <p>
              Try a pair of colours in our <Link href="/contrast-checker">contrast checker</Link>.
            </p>
          )}
        </>
      )}

      <h2>Can an automated test check it?</h2>
      {c.rules.length ? (
        <>
          <p>
            <strong>Partly.</strong> Our scanner runs {c.rules.length === 1 ? "this axe-core rule" : `these ${c.rules.length} axe-core rules`}{" "}
            for {c.num} whenever your chosen WCAG version and level include it. {c.rules.length === 1 ? "It" : "They"} can prove some
            failures, but a pass doesn’t prove the page meets the criterion: a person still needs to do the checks
            above.
          </p>
          <ul>
            {c.rules.map((r) => (
              <li key={r.id}>
                {r.hasPage ? <Link href={`/rules/${r.id}`}>{r.title}</Link> : <a href={r.helpUrl}>{r.title}</a>}{" "}
                <code>{r.id}</code>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          <strong>No.</strong> {c.obsolete ? "Our scanner doesn’t test it: axe-core has retired its rules for it." : "No automated rule can test it, so it needs a person."}{" "}
          When it’s part of your target, our scan report lists it in the manual checklist with the steps above.
        </p>
      )}
      <p>
        <Link href="/">Scan a web page</Link> to see which criteria it fails, or read{" "}
        <Link href="/methodology">how the checker works</Link>.
      </p>

      <nav aria-label="Other criteria" className="pager">
        <ul>
          {prev && (
            <li>
              Previous: <Link href={`/wcag/${prev.slug}`}>{prev.num} {prev.name}</Link>
            </li>
          )}
          {next && (
            <li>
              Next: <Link href={`/wcag/${next.slug}`}>{next.num} {next.name}</Link>
            </li>
          )}
          <li>
            <Link href="/wcag">All WCAG criteria</Link>
          </li>
        </ul>
      </nav>
    </article>
  );
}
