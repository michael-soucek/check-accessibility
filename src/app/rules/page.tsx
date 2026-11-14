// /rules: index of the fix guides, grouped by topic.
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { RULE_PAGES } from "@/lib/content";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "Accessibility Fix Guides for Common WCAG Failures",
  description: `Plain-English fixes for ${RULE_PAGES.length} common accessibility problems found by automated tests: missing alt text, low contrast, unlabelled form fields, empty links and more.`,
  path: "/rules",
});

export default function RulesIndex() {
  const categories = [...new Set(RULE_PAGES.map((r) => r.category))].sort();
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Fix guides", path: "/rules" },
        ]}
      />
      <h1>Accessibility fix guides</h1>
      <p className="lede">
        {RULE_PAGES.length} of the problems automated testing finds most often, each with who it affects and how to fix
        it. Every guide is named after the <a href="https://github.com/dequelabs/axe-core">axe-core</a> rule that
        detects it, the same name our scan reports use.
      </p>
      <p>
        Looking for a requirement rather than a problem? See <Link href="/wcag">all WCAG success criteria</Link>.
      </p>
      {categories.map((cat) => (
        <section key={cat} aria-labelledby={`cat-${slug(cat)}`}>
          <h2 id={`cat-${slug(cat)}`}>{cat}</h2>
          <ul className="link-list">
            {RULE_PAGES.filter((r) => r.category === cat).map((r) => (
              <li key={r.id}>
                <Link href={`/rules/${r.id}`}>{r.title}</Link> <code>{r.id}</code>
                <span className="sub">
                  {r.criteria.length
                    ? `WCAG ${r.criteria.map((c) => c.num).join(", ")}`
                    : "Best practice, not a WCAG requirement"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
