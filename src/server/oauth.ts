// "Continue with Google" and "Continue with GitHub" (OAuth 2.0).
//
// The dance, in plain words:
//   1. You click the button. We make a random "state" value (and for Google
//      a PKCE "verifier"), keep them in a short-lived cookie, and send you to
//      Google/GitHub with the state.
//   2. You approve there. They send you back to our callback address with a
//      one-time "code" and the same state.
//   3. We check the state matches the cookie (so nobody can sneak a code from
//      THEIR account into YOUR browser: "login CSRF"), then swap the code for
//      your verified email address, server to server, using our secret.
//   4. Same as an email link from here on: find or create the account,
//      start a session (auth.ts).
//
// No library: two providers, each a few URLs. Settings in the server's .env:
//   GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET  (Google Cloud console)
//   GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET  (GitHub developer settings)
// A provider without settings simply doesn't show a button.

import { createHash, randomBytes } from "node:crypto";
import { statements } from "./db";
import { normalizeEmail, publicUrl, userForEmail, type User } from "./auth";

export type Provider = "google" | "github";
export const PROVIDERS: Provider[] = ["google", "github"];
export const PROVIDER_NAME: Record<Provider, string> = { google: "Google", github: "GitHub" };
export const STATE_COOKIE = "oauth_state";

const creds = (p: Provider) => {
  const id = process.env[`${p.toUpperCase()}_CLIENT_ID`];
  const secret = process.env[`${p.toUpperCase()}_CLIENT_SECRET`];
  return id && secret ? { id, secret } : null;
};
export const enabledProviders = () => PROVIDERS.filter((p) => creds(p) !== null);
export const isProvider = (p: string): p is Provider => (PROVIDERS as string[]).includes(p);

const b64url = (b: Buffer) => b.toString("base64url");
const callbackUrl = (p: Provider) => `${publicUrl()}/api/auth/callback/${p}`;

/** Step 1: where to send the browser, and the cookie value to remember. */
export function startOAuth(p: Provider): { redirect: string; cookie: string } | null {
  const c = creds(p);
  if (!c) return null;
  const state = b64url(randomBytes(24));
  const verifier = b64url(randomBytes(32));
  let url: URL;
  if (p === "google") {
    url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: c.id,
      redirect_uri: callbackUrl(p),
      response_type: "code",
      scope: "openid email", // only your email address: nothing else
      state,
      // PKCE: even if someone intercepted the code, it's useless without the verifier.
      code_challenge: b64url(createHash("sha256").update(verifier).digest()),
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();
  } else {
    url = new URL("https://github.com/login/oauth/authorize");
    url.search = new URLSearchParams({
      client_id: c.id,
      redirect_uri: callbackUrl(p),
      scope: "user:email", // read your email addresses: nothing else
      state,
      allow_signup: "true",
    }).toString();
  }
  return { redirect: url.href, cookie: `${p}.${state}.${verifier}` };
}

/** Step 3a: does the state that came back match what this browser started with? */
export function checkState(p: Provider, stateFromUrl: string | null, cookie: string | undefined): string | null {
  if (!cookie || !stateFromUrl) return null;
  const [cp, cs, verifier] = cookie.split(".");
  return cp === p && cs === stateFromUrl && verifier ? verifier : null;
}

export class OAuthError extends Error {}
type Fetch = typeof fetch;

/** Step 3b: swap the code for the person's id and VERIFIED email. `fetchImpl` is replaceable for tests. */
export async function identify(
  p: Provider,
  code: string,
  verifier: string,
  fetchImpl: Fetch = fetch,
): Promise<{ subject: string; email: string }> {
  const c = creds(p);
  if (!c) throw new OAuthError("not configured");
  const timeout = () => AbortSignal.timeout(10_000);

  if (p === "google") {
    const res = await fetchImpl("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: c.id,
        client_secret: c.secret,
        redirect_uri: callbackUrl(p),
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
      signal: timeout(),
    });
    const data = (await res.json().catch(() => ({}))) as { id_token?: string };
    if (!res.ok || !data.id_token) throw new OAuthError("token exchange failed");
    // The ID token came straight from Google over HTTPS in answer to our own
    // request (with our secret), so we can read it without checking its
    // signature (OpenID Connect allows this for a direct token response).
    // We still check it's meant for us, from Google, current, and verified.
    const claims = JSON.parse(Buffer.from(data.id_token.split(".")[1] ?? "", "base64url").toString()) as {
      iss?: string; aud?: string; exp?: number; sub?: string; email?: string; email_verified?: boolean;
    };
    if (claims.aud !== c.id) throw new OAuthError("token for another app");
    if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com") throw new OAuthError("wrong issuer");
    if (!claims.exp || claims.exp * 1000 < Date.now()) throw new OAuthError("expired");
    const email = normalizeEmail(claims.email);
    if (!claims.sub || !email || claims.email_verified !== true) throw new OAuthError("no verified email");
    return { subject: claims.sub, email };
  }

  // GitHub
  const res = await fetchImpl("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: c.id, client_secret: c.secret, redirect_uri: callbackUrl(p) }),
    signal: timeout(),
  });
  const tok = (await res.json().catch(() => ({}))) as { access_token?: string };
  if (!res.ok || !tok.access_token) throw new OAuthError("token exchange failed");
  const headers = {
    Authorization: `Bearer ${tok.access_token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "accessibility-checker",
  };
  const [userRes, emailsRes] = await Promise.all([
    fetchImpl("https://api.github.com/user", { headers, signal: timeout() }),
    fetchImpl("https://api.github.com/user/emails", { headers, signal: timeout() }),
  ]);
  const user = (await userRes.json().catch(() => ({}))) as { id?: number };
  const emails = (await emailsRes.json().catch(() => [])) as { email: string; primary: boolean; verified: boolean }[];
  // Only a VERIFIED address counts: otherwise anyone could add your email,
  // unverified, to a GitHub account and sign in here as you.
  const best = Array.isArray(emails)
    ? (emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified))
    : undefined;
  const email = normalizeEmail(best?.email);
  if (!userRes.ok || !user.id || !email) throw new OAuthError("no verified email");
  return { subject: String(user.id), email };
}

const sql = statements((db) => ({
  find: db.prepare(
    `SELECT u.id, u.email, u.created_at FROM identities i JOIN users u ON u.id = i.user_id
     WHERE i.provider = ? AND i.subject = ?`,
  ),
  link: db.prepare(
    `INSERT INTO identities (provider, subject, user_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING`,
  ),
}));

/**
 * Step 4: the account for this outside identity.
 * Known identity → its account (even if their email changed since).
 * New identity → the account with that verified email (so "Continue with
 * Google" and an email link reach the SAME account), or a new one.
 */
export function userForIdentity(p: Provider, subject: string, email: string, now = Date.now()): User {
  const known = sql().find.get(p, subject) as { id: string; email: string; created_at: number } | undefined;
  if (known) return { id: known.id, email: known.email, createdAt: known.created_at };
  const user = userForEmail(email, now);
  sql().link.run(p, subject, user.id, now);
  return user;
}
