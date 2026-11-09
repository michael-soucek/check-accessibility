import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { currentUser } from "@/server/auth";
import { Analytics } from "@/components/Analytics";
import "@/styles/base.css";
import "@/styles/report.css";
import "@/styles/site.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL), // makes canonical and social links absolute
  alternates: { canonical: "./" },
  title: { default: `${SITE_NAME}: free WCAG website and PDF checker`, template: `%s | ${SITE_NAME}` },
  description:
    "Check any web page against WCAG 2.0, 2.1 or 2.2 at Level A, AA or AAA. See exactly where each problem is and how to fix it.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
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
                <li className="nav-account">
                  {user ? <Link href="/account">Your scans</Link> : <Link href="/signin">Sign in</Link>}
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
            <p>
              Automated checks find many accessibility problems, but not all of them. A clean result here is a
              starting point, not a certificate of conformance.
            </p>
          </div>
        </footer>
        <Analytics token={process.env.CF_ANALYTICS_TOKEN} />
      </body>
    </html>
  );
}
