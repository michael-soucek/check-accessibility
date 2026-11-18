// /rules/<axe rule id>: one fix guide per rule, from src/lib/fixes.ts.
// The same text the scan report shows, readable without running a scan.
import type { Metadata } from "next";
import Link from "next/link";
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
  return pageMeta({
    // The rule id is what people search for (it's what axe and Lighthouse print).
    title: firstFit(`How to Fix “${r.id}”: ${r.title}`, `How to Fix the “${r.id}” Accessibility Error`, `How to Fix “${r.id}” (axe-core)`, `Fix “${r.id}”`),
    description: shorten(`${r.guide.why} How to fix it: ${r.guide.fix}`),
    path: `/rules/${r.id}`,
    absolute: true,
  });
}

export default async function RulePage({ params }: PageProps<"/rules/[rule]">) {
  const r = rulePage((await params).rule);
  if (!r) notFound();
  const g = r.guide;

  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Fix guides", path: "/rules" },
          { name: r.id, path: `/rules/${r.id}` },
        ]}
      />
      <h1>{r.title}</h1>
      <p className="lede">
        How to fix the <code>{r.id}</code> accessibility rule. {r.category}.{" "}
        {r.bestPractice ? "A best practice, not a WCAG requirement." : null}
      </p>

      <h2>What this rule checks</h2>
      <p>{r.description}</p>

      <h2>Who is affected</h2>
      <p>{g.why}</p>

      <h2>How to fix it</h2>
      <p>{g.fix}</p>
      {r.id === "color-contrast" && (
        <p>
          Try colours in the <Link href="/contrast-checker">contrast checker</Link>: it shows the ratio and suggests the
          closest colour that passes.
        </p>
      )}

      {g.before && g.after && (
        <>
          <h2>Example</h2>
          <div className="example">
            <div>
              <h3>Before</h3>
              <pre>
                <code>{g.before}</code>
              </pre>
            </div>
            <div>
              <h3>After</h3>
              <pre>
                <code>{g.after}</code>
              </pre>
            </div>
          </div>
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

      <h2>Find it on your own page</h2>
      <p>
        <Link href="/">Scan a web page</Link> and the report lists every element that fails this rule, with screenshots
        outlining where they are, the code, and a selector you can paste into your browser’s developer tools.
      </p>

      <h2>More detail</h2>
      <ul>
        <li>
          <a href={r.helpUrl}>Deque University’s reference for {r.id}</a> (the makers of axe-core, the engine our
          scanner uses)
        </li>
        <li>
          <Link href="/rules">All fix guides</Link>
        </li>
      </ul>
    </article>
  );
}
