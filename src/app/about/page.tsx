// /about: what the site is, who it's for and what it can't do.
// The publisher is the site itself; no people are named (see DECISIONS.md).
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { coverageNumbers } from "@/lib/content";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "About the Free WCAG Accessibility Checker",
  description:
    "What checkaccessibility.org does, how a scan works, who it is for, and why an automated check is a starting point that never replaces testing by a person.",
  path: "/about",
});

export default function About() {
  const n = coverageNumbers();
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]}
      />
      <h1>About checkaccessibility.org</h1>
      <p className="lede">
        A free tool that checks web pages and PDFs against the Web Content Accessibility Guidelines (WCAG), shows where
        each problem is, and explains how to fix it in plain English.
      </p>

      <h2>What it does</h2>
      <ul>
        <li>
          <strong><Link href="/">Web page and site checker</Link>:</strong> tests one public page, or a sample of up to
          10 pages from a site, against WCAG 2.0, 2.1 or 2.2 at Level A, AA or AAA (2.2 AA by default).
        </li>
        <li>
          <strong><Link href="/pdf">PDF checker</Link>:</strong> checks tags, text, title, language, alt text, tables,
          headings and form fields. It runs in your browser; the file is never uploaded.
        </li>
        <li>
          <strong><Link href="/contrast-checker">Contrast checker</Link>:</strong> tests two colours against AA and AAA
          and suggests the closest colour that passes.
        </li>
        <li>
          <strong><Link href="/rules">Fix guides</Link> and <Link href="/wcag">WCAG criteria</Link>:</strong> who each
          problem affects, how to fix it, and how to check each criterion by hand.
        </li>
      </ul>
      <p>Scanning is free and needs no account. An optional account keeps a list of your scans and your checklist answers.</p>

      <h2>How a scan works</h2>
      <p>
        The scanner opens the page in a real browser (Chromium), runs the open-source axe-core rules for the WCAG
        criteria in your target, and reports each failure with a screenshot, the code, where it is on the page and how
        to fix it. Every criterion gets a status: fails, needs review, passed the automated part, nothing to test, or
        must be checked by a person. The full details, including how the score is worked out, are on{" "}
        <Link href="/methodology">how the checker works</Link>.
      </p>

      <h2>What it can’t do</h2>
      <p>
        Automated rules can test part of {n.autoAa22} of the {n.aa22} WCAG 2.2 Level AA success criteria, and most of
        those only partly. A machine can prove a failure, but not a pass. It can’t tell whether alt text is meaningful,
        whether the page works well with only a keyboard or a screen reader, or whether captions are accurate.
      </p>
      <p>
        So a clean result is a starting point, not a certificate. Every report ends with a checklist of what a person
        still needs to test, and we never say a page “conforms” on the strength of an automated scan. For legal or
        contractual compliance, have the site tested by people, including people with disabilities.
      </p>

      <h2>Who it’s for</h2>
      <ul>
        <li>Developers and designers who want to find and fix problems before they ship.</li>
        <li>Content editors checking a page or a PDF before publishing it.</li>
        <li>
          Site owners and project managers who need a first picture of where a site stands and what to ask testers to
          check.
        </li>
        <li>Anyone learning WCAG who wants to see what each criterion means on a real page.</li>
      </ul>

      <h2>Who runs it</h2>
      <p>
        checkaccessibility.org is an independent site. It isn’t affiliated with W3C, which publishes WCAG, or with
        Deque, which makes axe-core. It doesn’t sell overlays or certificates. How we handle your data is on the{" "}
        <Link href="/privacy">privacy page</Link>, and how to reach us is on the <Link href="/contact">contact page</Link>.
      </p>

      <p>
        <Link href="/">Scan a web page</Link> · <Link href="/pdf">Check a PDF</Link> ·{" "}
        <Link href="/methodology">How it works</Link>
      </p>
    </article>
  );
}
