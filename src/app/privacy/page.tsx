// /privacy: what the site collects and why. Every statement here describes what
// the code does; if the code changes (src/server/db.ts, auth.ts, oauth.ts,
// mail.ts, jobs.ts, rateLimit.ts, components/Analytics.tsx), change this too.
// The numbers come from src/lib/retention.ts, the same constants the code uses.
import Link from "next/link";
import { Breadcrumbs } from "@/components/JsonLd";
import { pageMeta } from "@/lib/meta";
import { KEEP_DAYS, KEEP_DAYS_SIGNED_IN, RATE_WINDOW_MINUTES, SESSION_DAYS, TOKEN_MINUTES } from "@/lib/retention";
import { CONTACT_EMAIL, OPERATOR, SITE_URL } from "@/lib/site";

const UPDATED = "2026-11-17";

export const metadata = pageMeta({
  title: "Privacy Policy",
  description:
    "What checkaccessibility.org collects (no account needed to scan), why, where it is stored, how long it is kept, which services are involved, and how to delete your account.",
  path: "/privacy",
});

export default function Privacy() {
  return (
    <article className="explainer">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ]}
      />
      <h1>Privacy policy</h1>
      <p className="lede">
        What this site ({SITE_URL.replace("https://", "")}) collects, why, and how long it keeps it. In short: you can
        scan without an account, there are no advertising or tracking cookies, and PDFs never leave your computer.
      </p>
      <p>
        Last updated: <time dateTime={UPDATED}>17 November 2026</time>
      </p>

      <h2>Who is responsible for your data</h2>
      <p>
        This site is run by {OPERATOR}, an individual based in Minnesota, United States, who is the “controller” of the
        personal data described here.{" "}
        {CONTACT_EMAIL ? (
          <>
            Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </>
        ) : (
          <>
            See the <Link href="/contact">contact page</Link>.
          </>
        )}
      </p>

      <h2>Without an account</h2>
      <h3>Web page and site scans</h3>
      <p>When you scan a web page or a site, we store:</p>
      <ul>
        <li>the address you entered and the options you chose (WCAG version, level, best practices);</li>
        <li>
          the report: the problems found, snippets of the page’s code, screenshots of the page with problems outlined,
          and the links found on the page (site scans use them to choose more pages);
        </li>
        <li>when the scan was made and whether it finished.</li>
      </ul>
      <p>
        Each report has a random, unguessable address. Anyone you share that address with can open it, and reports
        tell search engines not to list them. Anonymous scans, with their screenshots, are deleted automatically{" "}
        {KEEP_DAYS} days after they were made.
      </p>
      <p>
        Our scanner visits the address you enter from our own server, so the site being scanned sees our server, not
        you. Only scan pages that are public; pages behind a login can’t be reached anyway.
      </p>

      <h3>Limiting how many scans one visitor can start</h3>
      <p>
        To stop one person keeping the scanner busy for everyone, we count scan and sign-in requests per visitor. For
        this we store a one-way hash of your IP address, not the address itself, with the time of the request. These
        records are deleted once they are older than {RATE_WINDOW_MINUTES} minutes.
      </p>

      <h3>PDF and contrast checks</h3>
      <p>
        The <Link href="/pdf">PDF checker</Link> runs entirely in your browser: the file is never uploaded to us. The{" "}
        <Link href="/contrast-checker">contrast checker</Link> also works in your browser.
      </p>

      <h3>Checklist answers</h3>
      <p>
        If you fill in the manual checklist under a report without being signed in, your answers are saved only in
        your own browser (its local storage), not sent to us. You can clear them from the checklist or by clearing your
        browser’s site data.
      </p>

      <h2 id="extension">The browser extension</h2>
      <p>
        The Check Accessibility extension for Chrome checks the page open in your own browser. It collects no
        personal data and sends nothing to us or anyone else:
      </p>
      <ul>
        <li>
          It can read a tab only after you click its icon or press its shortcut on that tab, and only until the tab
          goes to another page (Chrome’s “activeTab” permission). It cannot see your other tabs or your browsing.
        </li>
        <li>
          The check runs inside your browser with the copy of axe-core that ships with the extension. No page
          content, address or result is uploaded, and the extension loads no code from the internet.
        </li>
        <li>
          Results are kept in your browser’s memory for the extension (cleared when you close the browser), and your
          settings (WCAG version and level) in its local storage. Removing the extension deletes both.
        </li>
        <li>
          “Download full report” and “Copy summary” create the file or text on your computer; nothing is sent.
          Links in the panel to this website are ordinary links: if you follow one, this policy’s website sections
          apply.
        </li>
      </ul>

      <h2>With an account</h2>
      <p>An account is optional. It keeps a list of your scans and saves your checklist answers. We store:</p>
      <ul>
        <li>your email address and when the account was created;</li>
        <li>
          if you sign in with Google or GitHub: which service it was and that service’s id number for your account, so
          you can still sign in if you change your email there. We ask Google only for your email address and GitHub
          only for your email addresses, and use only a verified one. We never see your password, contacts or
          repositories;
        </li>
        <li>which scans you started while signed in;</li>
        <li>your checklist answers and notes for those scans;</li>
        <li>
          your sign-in sessions and emailed sign-in links, stored only as one-way hashes, so a copy of our database
          can’t be used to sign in.
        </li>
      </ul>
      <p>
        We use your email address only to send you sign-in links. We don’t send newsletters or marketing, and we don’t
        sell or share it.
      </p>
      <p>
        Scans you start while signed in are kept for {KEEP_DAYS_SIGNED_IN} days. A sign-in link expires after{" "}
        {TOKEN_MINUTES} minutes and works once; a sign-in lasts {SESSION_DAYS} days in that browser, or until you sign
        out. Your account itself is kept until you delete it.
      </p>

      <h2>Cookies and browser storage</h2>
      <ul>
        <li>
          <strong>Sign-in cookie</strong> (<code>sid</code>): set only when you sign in, so the site knows it’s you.
          It lasts {SESSION_DAYS} days or until you sign out, can’t be read by page scripts, and is only sent over
          HTTPS.
        </li>
        <li>
          <strong>Sign-in check cookie</strong> (<code>oauth_state</code>): set only when you choose to continue with
          Google or GitHub, to check that the reply really belongs to the sign-in you started. It lasts 10 minutes.
        </li>
        <li>
          <strong>Browser storage</strong>: checklist answers when you aren’t signed in (see above), and a short-lived
          note that moves keyboard focus to a report when its scan finishes.
        </li>
      </ul>
      <p>There are no advertising, tracking or third-party cookies, which is why there is no cookie banner.</p>

      <h2>Visitor statistics</h2>
      <p>
        We count visits with Cloudflare Web Analytics, which doesn’t use cookies. When a page loads, a script from
        Cloudflare reports things like the page address, the referring site, and the browser and device type, so we can
        see which pages are used. We use the totals only. It is never loaded on the page that completes an email sign-in,
        because that page’s address contains your one-time sign-in link. We don’t use Google Analytics or any
        advertising tools.
      </p>

      <h2>Where it is stored</h2>
      <p>
        Everything above that we store is kept in one database and folder of reports on a single server we rent from
        Oracle Cloud, in the United States. Connections to the site are encrypted (HTTPS). Like most servers, ours keeps
        technical error logs, which can include the address of a page that failed to scan.
      </p>

      <h2>Services we use</h2>
      <ul>
        <li>
          <strong>Oracle Cloud</strong>: hosts the server and its data.
        </li>
        <li>
          <strong>Resend</strong>: sends sign-in emails, so it receives your email address and the email’s contents (the
          link).
        </li>
        <li>
          <strong>Google and GitHub</strong>: only if you choose to sign in with them. What they record is covered by
          their own privacy policies.
        </li>
        <li>
          <strong>Cloudflare</strong>: visitor statistics (above). Cloudflare also provides our domain name; your visits
          go straight to our server, not through Cloudflare.
        </li>
      </ul>
      <p>We don’t sell personal information or share it with advertisers.</p>

      <h2>Deleting your data</h2>
      <ul>
        <li>
          <strong>Your account:</strong> on <Link href="/account">your account page</Link>, choose “Delete my account”.
          This immediately deletes your email address, sign-in sessions, Google or GitHub links and saved checklist
          answers. Your scan reports are disconnected from you (people you shared links with can still open them) and
          are then deleted on the anonymous schedule: {KEEP_DAYS} days after each scan was made.
        </li>
        <li>
          <strong>A copy of your data:</strong> your account page lists your scans with links to every report, and each
          report’s checklist can be downloaded as a CSV file.
        </li>
        <li>
          <strong>Anonymous scans</strong> aren’t linked to you, so we can’t find “your” scans; they are deleted after{" "}
          {KEEP_DAYS} days.
        </li>
      </ul>

      <h2>Legal bases (EEA and UK visitors)</h2>
      <ul>
        <li>
          <strong>Running scans and keeping reports</strong>: to provide the service you asked for (performance of a
          contract), and our legitimate interest in a working, fair tool.
        </li>
        <li>
          <strong>Your account and sign-in emails</strong>: to provide the account you asked for (performance of a
          contract).
        </li>
        <li>
          <strong>Hashed visitor ids for scan limits, and the per-site scan cap</strong>: our legitimate interest in
          keeping the scanner available and stopping it being used against other sites.
        </li>
        <li>
          <strong>Visitor statistics</strong>: our legitimate interest in knowing which pages are used, using a
          cookieless service that only gives us totals.
        </li>
      </ul>

      <h2>Your rights</h2>
      <p>
        Depending on where you live (including the EEA, the UK and US states such as California), you may have the right
        to access the personal data we hold about you, correct it, delete it, restrict or object to how we use it, and
        receive a copy in a portable format. Most of this you can do yourself (see “Deleting your data” above); for
        anything else, contact us using the details at the top. We don’t sell personal data or use it for targeted
        advertising. If you’re in the EEA or UK, you can also complain to your local data protection authority, though
        we’d appreciate the chance to fix things first.
      </p>

      <h2>International transfers</h2>
      <p>
        We are based in the United States, and our server (Oracle Cloud) and the services we use (Resend, Cloudflare,
        and Google or GitHub if you sign in with them) process data in the United States or other countries. If you use
        the site from the EEA or UK, your data is transferred to the US so we can provide the service you asked for.
      </p>

      <h2>Site owners</h2>
      <p>
        If you own a site and want us to stop scanning it, or want a report about your site removed, contact us using
        the details at the top. See the <Link href="/terms">terms</Link> for how this works.
      </p>

      <h2>Children</h2>
      <p>The site is a tool for people who build and check websites. It isn’t aimed at children.</p>

      <h2>Changes and questions</h2>
      <p>
        If what we collect changes, we’ll update this page and the date at the top.{" "}
        {CONTACT_EMAIL ? (
          <>
            Questions or requests about your data: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </>
        ) : (
          <>
            See the <Link href="/contact">contact page</Link> for how to reach us.
          </>
        )}
      </p>
    </article>
  );
}
