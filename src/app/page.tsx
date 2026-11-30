import Link from "next/link";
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
      <div className="home-hero">
        <section className="hero" aria-labelledby="home-title">
            <h1 id="home-title">
              Free WCAG <span className="mark">accessibility</span> checker
            </h1>
            <p>
              Find accessibility problems on any public page, see exactly where each one is, and get a plain-English
              fix. Test against WCAG 2.0, 2.1 or 2.2 at Level A, AA or AAA. Free, and no sign-up needed.
            </p>
        </section>
        <ScanForm />

        <figure className="demo" aria-labelledby="demo-caption">
          <div className="demo-window" aria-hidden="true">
            <div className="demo-bar">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
              w3.org/WAI/demos/bad/before/home.html
            </div>
            <div className="demo-page">
              <div className="demo-row">
                <div className="demo-block" style={{ width: "30%" }} />
                <div className="demo-block" style={{ width: "50%", marginLeft: "auto" }} />
              </div>
              <div className="demo-row">
                <div className="demo-img demo-flag">
                  <b>1</b>
                </div>
                <div className="demo-img" />
              </div>
              <div className="demo-block" style={{ width: "86%" }} />
              <div className="demo-block demo-flag serious" style={{ width: "58%" }}>
                <b>2</b>
              </div>
              <div className="demo-block" style={{ width: "72%" }} />
            </div>
            <div className="demo-summary">
              <p className="demo-score">
                58<small>/100</small>
              </p>
              <ol>
                <li>
                  <span className="sev-c">1</span> Images must have alternative text, 33 elements
                </li>
                <li>
                  <span className="sev-s">2</span> Links must have discernible text, 7 elements
                </li>
                <li>
                  <span className="sev-s">3</span> Text contrast too low, 2 elements
                </li>
              </ol>
            </div>
          </div>
          <figcaption id="demo-caption">
            Example: our report for W3C’s deliberately inaccessible demo page scores 58 out of 100, with each
            problem outlined on a screenshot.
          </figcaption>
        </figure>
      </div>

      <section className="home-section" aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <p className="section-lede">One address in, a full report out.</p>
        <ol className="steps">
          <li>
            <h3>Paste an address</h3>
            <p>Any public page. Choose the WCAG version and level, or keep the defaults: WCAG 2.2, Level AA.</p>
          </li>
          <li>
            <h3>We test it in a real browser</h3>
            <p>
              The page loads in Chromium, and axe-core checks it. Each finding is matched to the WCAG success
              criterion it breaks.
            </p>
          </li>
          <li>
            <h3>Fix what matters first</h3>
            <p>A score, the biggest wins, and every problem with a screenshot and a plain-English fix.</p>
          </li>
        </ol>
      </section>

      <section className="home-section" aria-labelledby="get-title">
        <h2 id="get-title">What you get</h2>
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
      </section>

      <section className="home-section" aria-labelledby="learn-title">
        <h2 id="learn-title">Learn and fix</h2>
        <ul className="facts links">
          <li>
            <strong>
              <Link href="/rules">Fix guides</Link>
            </strong>{" "}
            Who each common failure affects and how to fix it, with before-and-after code.
          </li>
          <li>
            <strong>
              <Link href="/wcag">WCAG criteria</Link>
            </strong>{" "}
            Every WCAG success criterion, how to check it by hand, and whether a machine can test it.
          </li>
          <li>
            <strong>
              <Link href="/contrast-checker">Contrast checker</Link>
            </strong>{" "}
            Test two colours against AA and AAA and get the closest colour that passes.
          </li>
          <li>
            <strong>
              <Link href="/methodology">How it works</Link>
            </strong>{" "}
            What we test, how the score works, and what automated tools can’t check.
          </li>
        </ul>
      </section>

      <section className="cta-band" aria-labelledby="pdf-cta-title">
        <div>
          <h2 id="pdf-cta-title">Checking a PDF instead?</h2>
          <p>The PDF checker runs entirely in your browser. Your file is never uploaded.</p>
        </div>
        <Link href="/pdf" className="button">
          Check a PDF
        </Link>
      </section>
    </>
  );
}
