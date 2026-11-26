// /rules/<axe rule id>: one fix guide per rule, from src/lib/fixes.ts (the same
// short text the scan report shows) plus, where written, the long article in
// src/data/ruleArticles (what the error message means, how to find it, how to fix it).
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/JsonLd";
import { RULE_PAGES, rulePage, shorten } from "@/lib/content";
import { firstFit, pageMeta } from "@/lib/meta";

export const dynamicParams = false; // only the rules we have guides for

export function generateStaticParams() {
  return RULE_PAGES.map((r) => ({ rule: r.id }));
}

export async function generateMetadata({ params }: PageProps<"/rules/[rule]">): Promise<Metadata> {
  const r = rulePage((await params).rule);
  if (!r) return {};
  const a = r.article;
  return pageMeta({
    // The error message is what people search for (what Lighthouse or axe printed).
    title: a?.title ?? firstFit(`How to Fix “${r.id}”: ${r.title}`, `How to Fix the “${r.id}” Accessibility Error`, `How to Fix “${r.id}” (axe-core)`, `Fix “${r.id}”`),
    description: a?.description ?? shorten(`${r.guide.why} How to fix it: ${r.guide.fix}`),
    path: `/rules/${r.id}`,
    absolute: true,
  });
}

/** Text with `backticks` shown as code. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i}>{p}</code> : p))}</>;
}

function Example({ before, after, label }: { before: string; after: string; label?: string }) {
  const H = label ? "h4" : "h3"; // under the example's own heading when there are several
  return (
    <>
      {label && <h3>{label}</h3>}
      <div className="example">
        <div>
          <H>Before</H>
          <pre>
            <code>{before}</code>
          </pre>
        </div>
        <div>
          <H>After</H>
          <pre>
            <code>{after}</code>
          </pre>
        </div>
      </div>
    </>
  );
}

export default async function RulePage({ params }: PageProps<"/rules/[rule]">) {
  const r = rulePage((await params).rule);
  if (!r) notFound();
  const g = r.guide;
  const a = r.article;
  const related = (a?.related ?? []).map((id) => rulePage(id)).filter((x) => x !== undefined);

  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Fix guides", path: "/rules" },
          { name: r.id, path: `/rules/${r.id}` },
        ]}
      />
      <h1>{a ? <Rich text={a.h1} /> : r.title}</h1>
      <p className="lede">
        How to fix the <code>{r.id}</code> accessibility rule. {r.category}.{" "}
        {r.bestPractice ? "A best practice, not a WCAG requirement." : null}
      </p>

      {a && (
        <>
          <h2>The message you saw</h2>
          <dl className="messages">
            {a.lighthouse && (
              <>
                <dt>Lighthouse and PageSpeed Insights</dt>
                <dd>
                  <Rich text={a.lighthouse} />
                </dd>
              </>
            )}
            {a.otherMessages?.map((m) => (
              <Fragment key={m.message}>
                <dt>{m.tool}</dt>
                <dd>
                  <Rich text={m.message} />
                </dd>
              </Fragment>
            ))}
            <dt>axe-core, axe DevTools and this checker</dt>
            <dd>
              {r.title} <span className="muted">(rule </span>
              <code>{r.id}</code>
              <span className="muted">)</span>
            </dd>
          </dl>
          <p>
            {a.lighthouse
              ? "Lighthouse runs axe-core inside it, so both are the same check, and the fix below works whichever tool showed you the message."
              : "Lighthouse has no audit for this rule, so you’ll only see it from axe-core based tools."}
          </p>

          <h2>What it means</h2>
          {a.meaning.map((p) => (
            <p key={p}>
              <Rich text={p} />
            </p>
          ))}
        </>
      )}
      {!a && (
        <>
          <h2>What this rule checks</h2>
          <p>{r.description}</p>
        </>
      )}

      <h2>Who is affected</h2>
      <p>{g.why}</p>
      {a?.who.map((p) => (
        <p key={p}>
          <Rich text={p} />
        </p>
      ))}

      {a && (
        <>
          <h2>How to find it</h2>
          <ol>
            {a.find.map((s) => (
              <li key={s}>
                <Rich text={s} />
              </li>
            ))}
          </ol>
        </>
      )}

      <h2>How to fix it</h2>
      {a ? (
        <ol>
          {a.steps.map((s) => (
            <li key={s}>
              <Rich text={s} />
            </li>
          ))}
        </ol>
      ) : (
        <p>{g.fix}</p>
      )}
      {r.id === "color-contrast" && (
        <p>
          Try colours in the <Link href="/contrast-checker">contrast checker</Link>: it shows the ratio and suggests the
          closest colour that passes.
        </p>
      )}

      {a && a.examples.length > 0 ? (
        <>
          <h2>{a.examples.length === 1 ? "Example" : "Examples"}</h2>
          {a.examples.map((e) => (
            <Example key={e.label} {...e} label={a.examples.length === 1 ? undefined : e.label} />
          ))}
        </>
      ) : (
        g.before &&
        g.after && (
          <>
            <h2>Example</h2>
            <Example before={g.before} after={g.after} />
          </>
        )
      )}

      {a?.pitfalls && (
        <>
          <h2>Common mistakes</h2>
          <ul>
            {a.pitfalls.map((p) => (
              <li key={p}>
                <Rich text={p} />
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>WCAG success criteria</h2>
      {r.criteria.length ? (
        <>
          <p>When this rule fails, the page fails:</p>
          <ul>
            {r.criteria.map((c) => (
              <li key={c.num}>
                <Link href={`/wcag/${c.slug}`}>
                  {c.num} {c.name}
                </Link>{" "}
                (Level {c.level}, WCAG {c.versions.join(", ")})
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          None. This is a best practice: fixing it helps people using assistive technology, but it doesn’t affect WCAG
          conformance. Our scanner only reports it if you tick “Also show best-practice suggestions”.
        </p>
      )}

      <h2>{a ? "Check your fix" : "Find it on your own page"}</h2>
      <p>
        <Link href="/">Scan a web page</Link> and the report lists every element that fails this rule, with screenshots
        outlining where they are, the code, and a selector you can paste into your browser’s developer tools.
        {a && " Scan again after your change: when the rule no longer appears under the problems, the fix worked."}
      </p>
      {a && (
        <p>
          An automated pass means this rule found nothing wrong. It doesn’t prove the page is accessible: some of what
          WCAG asks for needs a person to check, and the report’s manual checklist lists those steps.
        </p>
      )}

      {related.length > 0 && (
        <>
          <h2>Related fix guides</h2>
          <ul>
            {related.map((x) => (
              <li key={x.id}>
                <Link href={`/rules/${x.id}`}>{x.article ? <Rich text={x.article.h1} /> : x.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>More detail</h2>
      <ul>
        <li>
          <a href={r.helpUrl}>Deque University’s reference for {r.id}</a> (the makers of axe-core, the engine our
          scanner uses)
        </li>
        {r.criteria.map((c) => (
          <li key={c.num}>
            <a href={c.understandingUrl}>W3C’s Understanding {c.num}</a>
          </li>
        ))}
        <li>
          <Link href="/rules">All fix guides</Link>
        </li>
      </ul>
    </article>
  );
}
