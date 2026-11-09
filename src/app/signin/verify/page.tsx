// The page a sign-in link opens. It does NOT sign you in by itself: email
// security scanners open links automatically, and would use up the one-time
// token. Pressing the button (a POST) signs you in. Works without JavaScript.

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Finish signing in", robots: { index: false } };

export default async function VerifyPage({ searchParams }: PageProps<"/signin/verify">) {
  const { token } = await searchParams;
  return (
    <section className="hero" aria-labelledby="verify-title">
      <h1 id="verify-title">Finish signing in</h1>
      <p>Press the button to sign in on this device.</p>
      <form method="post" action="/api/auth/verify">
        <input type="hidden" name="token" value={typeof token === "string" ? token : ""} />
        <button type="submit" className="button">
          Sign in
        </button>
      </form>
    </section>
  );
}
