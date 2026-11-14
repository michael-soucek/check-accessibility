// /wcag: every WCAG 2.x success criterion, by principle, with level and
// whether an automated test can check any part of it.
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { CRITERION_PAGES, coverageNumbers } from "@/lib/content";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "WCAG 2.2 Success Criteria List: Levels A, AA, AAA and What Can Be Tested",
  description:
    "Every WCAG 2.0, 2.1 and 2.2 success criterion: what it says, its level, how to check it by hand, and whether an automated accessibility test can check it.",
  path: "/wcag",
  absolute: true,
});

export default function WcagIndex() {
  const n = coverageNumbers();
  const principles = [...new Set(CRITERION_PAGES.map((c) => c.principle))];
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "WCAG criteria", path: "/wcag" },
        ]}
      />
      <h1>WCAG success criteria</h1>
      <p className="lede">
        WCAG 2.2 has {n.all22} success criteria: {n.aa22} at Levels A and AA, the level most laws point to, and the rest
        at AAA. Automated rules can test part of {n.auto22} of the {n.all22} ({n.autoAa22} of the {n.aa22} at Level AA).
        Everything else needs a person.
      </p>
      <p>
        Levels are cumulative: meeting Level AA means meeting every Level A and every Level AA criterion. WCAG 2.2
        includes 2.1 and 2.0, minus 4.1.1 Parsing, which W3C removed. The list below also shows that one, for older
        targets. The text comes from{" "}
        <a href="https://www.w3.org/WAI/WCAG22/quickref/">W3C’s official WCAG data</a>.
      </p>
      {principles.map((p) => {
        const items = CRITERION_PAGES.filter((c) => c.principle === p);
        const id = `p-${p.slice(0, 1)}`;
        return (
          <section key={p} aria-labelledby={id}>
            <h2 id={id}>{p}</h2>
            <div className="table-wrap report">
              <table>
                <caption className="visually-hidden">{p}: success criteria</caption>
                <thead>
                  <tr>
                    <th scope="col">Success criterion</th>
                    <th scope="col">Level</th>
                    <th scope="col">WCAG versions</th>
                    <th scope="col">Automated test</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.num}>
                      <th scope="row">
                        <Link href={`/wcag/${c.slug}`}>
                          {c.num} {c.name}
                        </Link>
                      </th>
                      <td>{c.level}</td>
                      <td>{c.obsolete ? "2.0, 2.1 (removed in 2.2)" : c.versions.join(", ")}</td>
                      <td>{c.rules.length ? `Partly (${c.rules.length} rule${c.rules.length === 1 ? "" : "s"})` : "No, manual only"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </article>
  );
}
