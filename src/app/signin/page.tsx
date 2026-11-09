import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/SignInForm";
import { currentUser } from "@/server/auth";
import { signInAvailable } from "@/server/mail";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await currentUser()) redirect("/account");
  const { expired } = await searchParams;
  return (
    <>
      <section className="hero" aria-labelledby="signin-title">
        <h1 id="signin-title">Sign in</h1>
        <p>
          An account keeps a list of your scans and saves your manual checklist answers, so you can pick up on
          another computer. Scanning works without one.
        </p>
      </section>
      {expired && (
        <p className="form-error" role="alert">
          That sign-in link has expired or was already used. Ask for a new one below.
        </p>
      )}
      {signInAvailable() ? (
        <SignInForm />
      ) : (
        <p className="note">Sign-in isn’t switched on yet on this server. Scanning works without an account.</p>
      )}
    </>
  );
}
