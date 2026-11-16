import type { Metadata } from "next";
import Link from "next/link";
import { SITE_INFO_PAGES, SITE_NAME, SITE_URL } from "@/lib/site";
import { AccountLink } from "@/components/AccountLink";
import { Analytics } from "@/components/Analytics";
import { JsonLd } from "@/components/JsonLd";
import "@/styles/base.css";
import "@/styles/report.css";
import "@/styles/site.css";

const HOME_TITLE = "Free WCAG Accessibility Checker for Websites & PDFs";
const HOME_DESCRIPTION =
  "Free accessibility checker: test any public web page against WCAG 2.2 AA (or 2.0/2.1, Level A–AAA). See problems outlined on screenshots, with plain-English fixes. No sign-up.";

// The defaults are the home page's; other pages set their own with pageMeta().
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL), // makes canonical and social links absolute
  alternates: { canonical: "./" },
  title: { default: HOME_TITLE, template: `%s | ${SITE_NAME}` },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION, url: "/", siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESCRIPTION },
};

// Who publishes the site, for search engines. The brand only: no people.
const SITE_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/apple-icon.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

// No cookies are read here, so every public page can be built ahead as static HTML.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to main content
        </a>
        <header className="site-header">
          <div className="inner">
            <Link href="/" className="brand">
              {SITE_NAME}
            </Link>
            <nav aria-label="Main">
              <ul className="nav">
                <li>
                  <Link href="/">Web page</Link>
                </li>
                <li>
                  <Link href="/pdf">PDF</Link>
                </li>
                <li>
                  <Link href="/contrast-checker">Contrast</Link>
                </li>
                <li>
                  <Link href="/rules">Fix guides</Link>
                </li>
                <li className="nav-account">
                  <AccountLink />
                </li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="site-main" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <div className="inner">
            <nav aria-label="Footer">
              <ul className="footer-nav">
                <li>
                  <Link href="/">Web page checker</Link>
                </li>
                <li>
                  <Link href="/pdf">PDF checker</Link>
                </li>
                <li>
                  <Link href="/contrast-checker">Contrast checker</Link>
                </li>
                <li>
                  <Link href="/rules">Fix guides</Link>
                </li>
                <li>
                  <Link href="/wcag">WCAG criteria</Link>
                </li>
                <li>
                  <Link href="/methodology">How it works</Link>
                </li>
                {SITE_INFO_PAGES.map((p) => (
                  <li key={p.path}>
                    <Link href={p.path}>{p.name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <p>
              Automated checks find many accessibility problems, but not all of them. A clean result here is a
              starting point, not a certificate of conformance.
            </p>
          </div>
        </footer>
        <JsonLd data={SITE_SCHEMA} />
        <Analytics token={process.env.CF_ANALYTICS_TOKEN} />
      </body>
    </html>
  );
}
