// /contact: how to reach the site. The address comes from CONTACT_EMAIL in
// src/lib/site.ts; until one is set, the page points to what visitors can
// already do themselves and doesn't show an address.
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { pageMeta } from "@/lib/meta";
import { LINKS_PER_EMAIL_PER_HOUR, TOKEN_MINUTES } from "@/lib/retention";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata = pageMeta({
  title: "Contact",
  description:
    "How to reach checkaccessibility.org about a scan result, a problem with the site, your account or your data, and what you can do yourself straight away.",
  path: "/contact",
});

export default function Contact() {
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]}
      />
      <h1>Contact</h1>
      {CONTACT_EMAIL ? (
        <p className="lede">
          Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> about a scan result you think is wrong, a problem
          using the site (including an accessibility problem with this site itself), your account or your data.
        </p>
      ) : (
        <p className="lede">
          We don’t have a contact inbox yet; when we do, its address will be on this page. Most things can already be
          done on the site itself, as below.
        </p>
      )}
      {CONTACT_EMAIL && (
        <p>
          When writing about a scan, include the address of the report (it starts with /scans/ or /sites/) so we can see
          what you saw. Please don’t send passwords or other private information.
        </p>
      )}

      <h2>Site owners</h2>
      <p>
        To stop your site being scanned, or to have a report about your site removed,{" "}
        {CONTACT_EMAIL ? (
          <>
            email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </>
        ) : (
          "contact us"
        )}{" "}
        with the site’s address. Blocking a site also blocks its subdomains. See the <Link href="/terms">terms</Link>.
      </p>

      <h2>Do it yourself</h2>
      <dl>
        <dt>Delete your account</dt>
        <dd>
          Sign in, open <Link href="/account">your account page</Link> and choose “Delete my account”. It takes effect
          straight away. See the <Link href="/privacy">privacy policy</Link> for exactly what is deleted.
        </dd>
        <dt>Get a copy of your data</dt>
        <dd>
          Your account page lists your scans with links to every report, and each report’s checklist can be downloaded
          as a CSV file.
        </dd>
        <dt>Sign-in link didn’t arrive</dt>
        <dd>
          Check your spam folder. Links expire after {TOKEN_MINUTES} minutes and work once; you can ask for up to {LINKS_PER_EMAIL_PER_HOUR} an hour on the{" "}
          <Link href="/signin">sign-in page</Link>.
        </dd>
        <dt>A scan failed or a page can’t be reached</dt>
        <dd>
          The scanner can only reach public pages, not pages behind a login, and it stops after 90 seconds. Very large
          pages may not finish. Try a smaller page from the same site.
        </dd>
        <dt>A result looks wrong</dt>
        <dd>
          Every failure in a report links to its fix guide and to the W3C and Deque explanations, which say exactly what
          the rule tests. “Needs review” means the tool couldn’t decide and a person should look.{" "}
          <Link href="/methodology">How the checker works</Link> explains each status and the score.
        </dd>
      </dl>

      <p>
        <Link href="/about">About this site</Link> · <Link href="/privacy">Privacy</Link> ·{" "}
        <Link href="/terms">Terms</Link>
      </p>
    </article>
  );
}
