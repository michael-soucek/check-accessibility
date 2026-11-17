// /terms: the rules for using the checker. Kept in plain language like the
// privacy page. Facts about limits come from the same constants the code uses.
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { pageMeta } from "@/lib/meta";
import { CONTACT_EMAIL, OPERATOR, SITE_URL } from "@/lib/site";
import { TARGET_MAX_PER_HOUR } from "@/lib/retention";

const UPDATED = "2026-11-16";

export const metadata = pageMeta({
  title: "Terms of Use",
  description:
    "The terms for using checkaccessibility.org: automated results are not legal advice or a certification, scan only sites you're allowed to test, no warranty, limits of liability, and how site owners can ask us to stop scanning.",
  path: "/terms",
});

function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  ) : (
    <Link href="/contact">the contact page</Link>
  );
}

export default function Terms() {
  const host = SITE_URL.replace("https://", "");
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Terms", path: "/terms" },
        ]}
      />
      <h1>Terms of use</h1>
      <p className="lede">
        The rules for using {host}. In short: the results are automated and can be wrong, they are not legal advice or
        a certificate that a site is accessible, and you should only scan sites you’re allowed to test.
      </p>
      <p>
        Last updated: <time dateTime={UPDATED}>16 November 2026</time>
      </p>

      <h2>Who runs the site</h2>
      <p>
        {host} is run by {OPERATOR}, an individual based in Minnesota, United States. Using the site means you agree to
        these terms. If you don’t agree, please don’t use it.
      </p>

      <h2>What the results are, and aren’t</h2>
      <ul>
        <li>
          Scans are automated. Automated tools find only some accessibility problems: many WCAG success criteria need a
          person to check them, and a tool can also flag something that isn’t a real problem. A report with no failures
          does not mean a page is accessible.
        </li>
        <li>
          Results are information, not legal advice, and not a certification, audit or statement that any page,
          document or site conforms to WCAG, the ADA, Section 508, the European Accessibility Act or any other law or
          standard. Don’t present a report as one.
        </li>
        <li>
          If you need to know whether you meet a legal requirement, ask a qualified accessibility specialist or lawyer.
        </li>
      </ul>

      <h2>Scan only what you’re allowed to test</h2>
      <ul>
        <li>
          Only scan web pages, sites and PDFs that you own, manage, or have permission to test, or that are public pages
          you are checking for your own information.
        </li>
        <li>
          Don’t use the checker to put load on someone else’s site, to get around a site’s access controls, or for any
          unlawful purpose. Don’t automate requests to the checker or try to get around its limits.
        </li>
        <li>
          To protect the sites being scanned, any one site can be scanned at most about {TARGET_MAX_PER_HOUR} pages an
          hour across all users, and our scanner identifies itself with a link to this page.
        </li>
        <li>
          We may refuse, limit or stop any scan, block any visitor, and block any site from being scanned, at any time.
        </li>
      </ul>

      <h2>Site owners</h2>
      <p>
        If you own a site and want us to stop scanning it, or want a report about your site removed, email <Contact />{" "}
        with the site’s address. We’ll add it to our block list, which also covers its subdomains, and delete its stored
        reports and screenshots.
      </p>

      <h2>Reports, screenshots and links</h2>
      <p>
        Reports contain screenshots and snippets of the scanned page, shown only so you can find and fix problems. They
        belong to the page’s owner, not to us or to you. Each report has a private, unguessable address; if you share it,
        whoever has it can open the report. Reports are deleted on the schedule in the{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>Accounts</h2>
      <p>
        Accounts are free and optional. Keep your sign-in links to yourself. You can delete your account at any time
        from your account page.
      </p>

      <h2>No warranty</h2>
      <p>
        The site is provided free of charge, “as is” and “as available”, without warranties of any kind, express or
        implied, including warranties of accuracy, completeness, merchantability, fitness for a particular purpose and
        non-infringement. We don’t promise that the site will always be available, error-free or secure, or that results
        are correct or complete.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent the law allows, {OPERATOR} is not liable for any indirect, incidental, special,
        consequential or punitive damages, or for lost profits, revenue, data or goodwill, arising from your use of, or
        reliance on, the site or its results, including any claim, complaint or lawsuit about the accessibility of a site
        you scanned. Because the site is free, our total liability for all claims is limited to US$0, or the smallest
        amount the law allows. Some places don’t allow these limits, so some of them may not apply to you. Nothing here
        limits liability that can’t be limited by law.
      </p>

      <h2>Changes and governing law</h2>
      <p>
        We may change the site or these terms. Changes take effect when posted here, with a new date at the top. These
        terms are governed by the laws of the State of Minnesota, United States, without regard to its conflict-of-laws
        rules, except where the law of the country you live in gives you rights that can’t be waived.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <Contact />.
      </p>
    </article>
  );
}
