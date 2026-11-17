import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/SignInForm";
import { currentUser } from "@/server/auth";
import { signInAvailable } from "@/server/mail";
import { enabledProviders, PROVIDER_NAME } from "@/server/oauth";

// A sign-in form has nothing to offer a searcher: kept out of the sitemap and the index.
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await currentUser()) redirect("/account");
  const { expired, error } = await searchParams;
  const providers = enabledProviders();
  const emailOn = signInAvailable();
  return (
    <>
      <section className="hero" aria-labelledby="signin-title">
        <h1 id="signin-title">Sign in or create an account</h1>
        <p>
          An account keeps a list of your scans and saves your manual checklist answers, so you can pick up on
          another computer. Scanning works without one. What we store is in the{" "}
          <Link href="/privacy">privacy policy</Link>; the rules for using the site are in the{" "}
          <Link href="/terms">terms</Link>.
        </p>
      </section>
      {expired && (
        <p className="form-error" role="alert">
          That sign-in link has expired or was already used. Ask for a new one below.
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error === "cancelled"
            ? "Sign-in was cancelled. You can try again, or use another way below."
            : "That sign-in didn’t work. Please try again, or use another way below."}
        </p>
      )}
      {providers.length > 0 && (
        <ul className="oauth-buttons">
          {providers.map((p) => (
            <li key={p}>
              {/* A plain link (GET), styled as a button: it navigates to Google/GitHub. */}
              <a className="button secondary" href={`/api/auth/oauth/${p}`}>
                Continue with {PROVIDER_NAME[p]}
              </a>
            </li>
          ))}
        </ul>
      )}
      {providers.length > 0 && emailOn && <p className="or">or use your email</p>}
      {emailOn && <SignInForm />}
      {!emailOn && providers.length === 0 && (
        <p className="note">Sign-in isn’t switched on yet on this server. Scanning works without an account.</p>
      )}
    </>
  );
}
