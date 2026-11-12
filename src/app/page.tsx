import { AppSchema } from "@/components/AppSchema";
import { ScanForm } from "@/components/ScanForm";
import { automatableCriteria, criteriaInScope } from "@/lib/wcag";

// Server component: these numbers are computed from W3C's data at build time.
export default function Home() {
  const total = criteriaInScope("2.2", "AA").length;
  const auto = automatableCriteria("2.2", "AA").size;

  return (
    <>
      <AppSchema
        path="/"
        name="WCAG website accessibility checker"
        description="Check any web page against WCAG 2.0, 2.1 or 2.2 at Level A, AA or AAA, with where each problem is and how to fix it."
      />
      <section className="hero" aria-labelledby="home-title">
        <h1 id="home-title">Check a web page against WCAG</h1>
        <p>
          Find accessibility problems on any public page, see exactly where each one is, and get a plain-English
          fix. Test against WCAG 2.0, 2.1 or 2.2 at Level A, AA or AAA.
        </p>
      </section>

      <ScanForm />

      <h2>What you get</h2>
      <ul className="facts">
        <li>
          <strong>Exactly where.</strong> A screenshot with each problem outlined, the part of the page it’s
          in, and the code.
        </li>
        <li>
          <strong>How to fix it.</strong> Plain-English steps, before-and-after code, and the exact replacement
          colour for contrast problems.
        </li>
        <li>
          <strong>Every success criterion.</strong> All {total} WCAG 2.2 AA criteria listed, each with what
          automated testing could and couldn’t check.
        </li>
        <li>
          <strong>No false promises.</strong> Machines can test {auto} of those {total} criteria, and only partly.
          We tell you which ones still need a person.
        </li>
      </ul>
    </>
  );
}
