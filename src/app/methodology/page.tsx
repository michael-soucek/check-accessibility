// /methodology: how the checker works and what it can't do, from DECISIONS.md.
// Numbers are computed from the same data the scanner uses.
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { coverageNumbers } from "@/lib/content";
import { pageMeta } from "@/lib/meta";
import { STATUS_LABEL } from "@/lib/conformance";

export const metadata = pageMeta({
  title: "How the Accessibility Checker Works: What Automated Tests Can and Can’t Find",
  description:
    "What our WCAG checker tests, how it decides pass, fail and needs review, how the score is worked out, and the parts of accessibility no automated tool can check.",
  path: "/methodology",
  absolute: true,
});

export default function Methodology() {
  const n = coverageNumbers();
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "How it works", path: "/methodology" },
        ]}
      />
      <h1>How the checker works</h1>
      <p className="lede">
        What we test, how results are decided, and, just as important, what no automated tool can tell you.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>
          Automated rules can test part of {n.autoAa22} of the {n.aa22} WCAG 2.2 Level AA success criteria ({n.auto22} of
          all {n.all22}), and most of those only partly.
        </li>
        <li>A machine can prove a failure. It can’t prove a pass.</li>
        <li>
          So we never say a page “conforms”. We show what failed, what passed the automated part, and what a person still
          has to check.
        </li>
      </ul>

      <h2>What a web page scan does</h2>
      <ol>
        <li>
          <strong>Opens the page in a real browser</strong> (Chromium, through Playwright), in a fresh session with no
          shared cookies. Many checks need the page as it is shown on screen: contrast needs the final colours, target
          size needs the layout, and content built by JavaScript doesn’t exist in the raw HTML.
        </li>
        <li>
          <strong>Runs axe-core {n.axeVersion}</strong>, the open-source rules engine from Deque that Google Lighthouse
          also uses. It is designed to report almost no false positives. We run only its stable rules and skip the
          “experimental” and “deprecated” ones, because accuracy comes before coverage.
        </li>
        <li>
          <strong>Chooses rules by WCAG criterion.</strong> You pick a WCAG version (2.0, 2.1 or 2.2) and level (A, AA
          or AAA; the default is 2.2 AA). We run every rule that tests a criterion in that target, using W3C’s own data
          for which criteria belong to which version and level. Levels are cumulative: AA means every A and AA
          criterion.
        </li>
        <li>
          <strong>Says where each problem is:</strong> the part of the page (header, navigation, main, footer), the
          nearest heading, a screenshot with the element outlined, its code, and a selector. Screenshots are limited to 5
          per rule and 60 per scan, to keep scans fast.
        </li>
        <li>
          <strong>Explains the fix</strong> in plain English with a before-and-after example, from our{" "}
          <Link href="/rules">fix guides</Link>. For colour contrast it gives the exact replacement colour (the same maths
          as our <Link href="/contrast-checker">contrast checker</Link>). Rules without a guide show axe’s own message.
        </li>
      </ol>

      <h2>Every criterion gets a status</h2>
      <p>
        Each success criterion in your target gets one of five results. The worst one wins: one failing rule fails the
        criterion.
      </p>
      <dl>
        <dt>{STATUS_LABEL.fail}</dt>
        <dd>A rule found a violation. This is proven.</dd>
        <dt>{STATUS_LABEL.review}</dt>
        <dd>axe found something it couldn’t decide, so a person has to look.</dd>
        <dt>{STATUS_LABEL["passed-automated"]}</dt>
        <dd>The rules passed, but they only cover part of the criterion. A pass is never proof.</dd>
        <dt>{STATUS_LABEL["not-present"]}</dt>
        <dd>For example, no video on the page, so the captions rule had nothing to test.</dd>
        <dt>{STATUS_LABEL.manual}</dt>
        <dd>No automated rule exists for it.</dd>
      </dl>
      <p>
        The verdict follows WCAG’s definition of conformance: any failing criterion at or below your target level means
        “does not conform”. Otherwise the report says there were no automated failures and how many criteria still need
        a person. Under every report is a checklist with plain-language steps for each of those. See{" "}
        <Link href="/wcag">every criterion and whether it can be tested automatically</Link>.
      </p>
      <p>
        axe’s best-practice rules (such as headings in order) are useful but are not WCAG requirements. They are off by
        default, shown separately when you turn them on, and never affect the verdict or the score.
      </p>

      <h2>The automated score</h2>
      <p>
        Every report has a score from 0 to 100. Each automated WCAG rule that applied to the page counts once, weighted
        by how badly a failure hurts: critical 10, serious 7, moderate 3, minor 1 (the same weights as Google
        Lighthouse). The score is the weight that passed divided by the weight that applied, rounded down, so a page with
        any failure can’t show 100.
      </p>
      <ul>
        <li>
          A rule counts once, however many elements fail it, so one repeated mistake on a long page doesn’t sink the
          score when one change would fix it.
        </li>
        <li>Rules that need review, rules with nothing to test, and best-practice rules don’t count.</li>
        <li>
          <strong>100 means no automated failures, not that the page is accessible.</strong>
        </li>
      </ul>

      <h2>Site scans</h2>
      <p>
        A site scan checks up to 10 pages: the one you enter plus a sample chosen from its links and sitemap. Pages are
        grouped by the shape of their address, and we take one from each group in turn, so the sample covers different
        templates (a blog post, the contact form, a shop page) rather than ten blog posts. W3C’s own evaluation method,
        WCAG-EM, samples too. We follow robots.txt for the pages we choose, and never pick links that do something, such
        as log out or add to cart.
      </p>

      <h2>PDF checks</h2>
      <p>
        The <Link href="/pdf">PDF checker</Link> runs entirely in your browser with pdf.js; the file is never uploaded. It
        checks whether the PDF is tagged, has real text rather than a scanned image, has a title that viewers show, has
        a language, gives images alternative text, gives tables header cells, tags its headings, names its form fields,
        has bookmarks if it is long (a best-practice suggestion), and has security settings that let screen readers in.
        Each check links to its WCAG criterion and W3C’s PDF technique. It also lists what a person must check, such as
        reading order and whether alt text actually describes each image.
      </p>

      <h2>What automated tools can’t test</h2>
      <p>No automated checker, ours included, can judge:</p>
      <ul>
        <li>Whether alt text is meaningful, or just present.</li>
        <li>Whether the whole page works with only a keyboard, in a sensible order, with visible focus.</li>
        <li>How the page sounds in a screen reader, and whether the reading order makes sense.</li>
        <li>Whether captions and transcripts are accurate and complete.</li>
        <li>Whether headings, labels and link text describe their purpose clearly.</li>
        <li>Whether error messages explain how to fix the mistake.</li>
        <li>Text over photos or gradients, and text inside images.</li>
      </ul>
      <p>
        That is why “overlay” products that promise automatic compliance are misleading, and why our report ends with a
        manual checklist rather than a certificate.
      </p>

      <h2>Privacy</h2>
      <ul>
        <li>Scanning needs no account. An account only keeps a list of your scans and your checklist answers.</li>
        <li>
          Scan results have unguessable addresses and are kept out of search engines. Anonymous scans are deleted after
          30 days; scans you start while signed in are kept for a year.
        </li>
        <li>PDFs never leave your computer.</li>
        <li>Visitor statistics are cookie-free (Cloudflare Web Analytics), so there is no cookie banner.</li>
      </ul>
      <p>
        The full details are in the <Link href="/privacy">privacy policy</Link>.
      </p>

      <p>
        <Link href="/">Scan a web page</Link> · <Link href="/pdf">Check a PDF</Link> ·{" "}
        <Link href="/contrast-checker">Check two colours</Link>
      </p>
    </article>
  );
}
