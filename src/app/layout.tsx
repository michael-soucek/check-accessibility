import type { Metadata } from "next";
import Link from "next/link";
import { SITE_INFO_PAGES, SITE_NAME, SITE_URL } from "@/lib/site";
import { AccountLink } from "@/components/AccountLink";
import { Analytics } from "@/components/Analytics";
import { JsonLd } from "@/components/JsonLd";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/atkinson-hyperlegible-mono";
import "@/styles/base.css";
import "@/styles/report.css";
import "@/styles/site.css";

const HOME_TITLE = "Free WCAG Accessibility Checker for Websites & PDFs";
const HOME_DESCRIPTION =
  "Free WCAG 2.2 accessibility checker for any web page or PDF. See each problem outlined on a screenshot, with a plain-English fix. No sign-up.";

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
              <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
                <rect width="32" height="32" rx="8" fill="#0d1321" />
                <circle cx="14" cy="14" r="7.5" fill="none" stroke="#ffffff" strokeWidth="2.6" />
                <path d="M19.5 19.5 25 25" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
                <path d="m10.6 14.2 2.3 2.3 4.3-4.6" fill="none" stroke="#ffd23f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="brand-name">{SITE_NAME}</span>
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
            <p className="footer-brand">{SITE_NAME}</p>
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
            <p>
              Set in Atkinson Hyperlegible, a typeface the Braille Institute designed to be easier to read for
              people with low vision.
            </p>
          </div>
        </footer>
        <JsonLd data={SITE_SCHEMA} />
        <Analytics token={process.env.CF_ANALYTICS_TOKEN} />
      </body>
    </html>
  );
}
