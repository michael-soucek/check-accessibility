// /wcag: every WCAG 2.x success criterion, by principle, with level and
// whether an automated test can check any part of it.
import Link from "next/link";
import { Breadcrumbs, JsonLd } from "@/components/JsonLd";
import { CRITERION_PAGES, coverageNumbers } from "@/lib/content";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "WCAG 2.2 Success Criteria: Every Level, Explained and Tested",
  description:
    "Every WCAG 2.0, 2.1 and 2.2 success criterion: what it says, its level, how to check it by hand, and whether an automated accessibility test can check it.",
  path: "/wcag",
  absolute: true,
});

// Short answers to what people search about WCAG itself. The same text goes in
// the FAQPage data, so search engines and readers see the same words.
// Checked 2026-11-26: WCAG 2.2 became a W3C Recommendation on 5 October 2023
// (current edition 12 December 2024); WCAG 3.0 is a Working Draft (latest 10 September 2026).
const FAQ: { id: string; q: string; a: string }[] = [
  {
    id: "how-to-pronounce-wcag", // linked from the 3.1.6 Pronunciation page
    q: "How do you pronounce WCAG?",
    a: "Most people say it as one word, “wuh-kag” (/ˈwʌkæɡ/). Others spell out the letters: W-C-A-G. Both are common, and you’ll hear both from accessibility professionals. W3C, which writes the standard, doesn’t give an official pronunciation that we could find.",
  },
  {
    id: "what-does-wcag-stand-for",
    q: "What does WCAG stand for?",
    a: "Web Content Accessibility Guidelines. It’s the international standard for making websites, apps and documents usable by disabled people, published by the World Wide Web Consortium (W3C).",
  },
  {
    id: "current-wcag-version",
    q: "What is the current version of WCAG?",
    a: "WCAG 2.2, published as a W3C Recommendation on 5 October 2023 and updated in December 2024. It includes everything in 2.1 and 2.0 except 4.1.1 Parsing. WCAG 3.0 is still a working draft, not a finished standard, so laws and contracts point to 2.1 or 2.2.",
  },
];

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
      <section aria-labelledby="about-wcag" className="faq">
        <h2 id="about-wcag">About WCAG</h2>
        {FAQ.map((f) => (
          <div key={f.id}>
            <h3 id={f.id}>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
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
