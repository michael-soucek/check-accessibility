// Step 7b: accounts, with sign-in by emailed link ("magic link").
//
// How it works:
//   1. You type your email. We make a random one-time token, store its HASH,
//      and email you a link containing the token. It expires in 15 minutes.
//   2. You open the link and press "Sign in". We hash the token, find it,
//      check it's unused and unexpired, mark it used, and create a session.
//   3. The session is a random value in a cookie. The database again stores
//      only its hash. The cookie is HttpOnly (page scripts can't read it),
//      Secure (HTTPS only) and SameSite=Lax (other sites can't send it along
//      with a form they submit to us).
//
// Why no passwords: nothing to leak, nothing to forget, no "forgot password"
// flow. Your email inbox is the key, just like "forgot password" already is
// on most sites.

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { statements } from "./db";

export const SESSION_COOKIE = "sid";
const TOKEN_MINUTES = 15;
const SESSION_DAYS = 30;
const LINKS_PER_EMAIL_PER_HOUR = 3; // stops someone flooding a stranger's inbox

export type User = { id: string; email: string; createdAt: number };

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const randomToken = () => randomBytes(32).toString("base64url"); // 256 bits: can't be guessed

/**
 * The site's public address, from configuration. Sign-in links are built from
 * this, NEVER from the request's Host header: an attacker could send a request
 * with a fake Host for YOUR email, and the link in your inbox would then point
 * to their server and hand them your token when you click it.
 */
export function publicUrl(): string {
  return (process.env.PUBLIC_URL ?? "http://localhost:3600").replace(/\/+$/, "");
}

const sql = statements((db) => ({
  recentLinks: db.prepare(`SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND created_at > ?`),
  addToken: db.prepare(`INSERT INTO login_tokens (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)`),
  // Mark used and return it in ONE statement, so a link can't be used twice
  // even if two requests arrive at the same moment.
  useToken: db.prepare(
    `UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING email`,
  ),
  userByEmail: db.prepare(`SELECT id, email, created_at FROM users WHERE email = ?`),
  addUser: db.prepare(`INSERT INTO users (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING`),
  addSession: db.prepare(`INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`),
  session: db.prepare(
    `SELECT u.id, u.email, u.created_at FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id_hash = ? AND s.expires_at > ?`,
  ),
  endSession: db.prepare(`DELETE FROM sessions WHERE id_hash = ?`),
  pruneTokens: db.prepare(`DELETE FROM login_tokens WHERE expires_at < ?`),
  pruneSessions: db.prepare(`DELETE FROM sessions WHERE expires_at < ?`),
  // Deleting an account: the scans stay (others may have the links) but no
  // longer belong to anyone; answers and sessions go with the user (CASCADE).
  unlinkScans: db.prepare(`UPDATE scans SET user_id = NULL WHERE user_id = ?`),
  unlinkSites: db.prepare(`UPDATE sites SET user_id = NULL WHERE user_id = ?`),
  deleteUser: db.prepare(`DELETE FROM users WHERE id = ?`),
}));

/** A cleaned-up email address, or null if it isn't one. Deliberately simple: the real test is whether the email arrives. */
export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}

/** Make a sign-in link for this email, or return "too-many". */
export function createSignInLink(email: string, now = Date.now()): { link: string } | "too-many" {
  sql().pruneTokens.run(now);
  const { n } = sql().recentLinks.get(email, now - 60 * 60 * 1000) as { n: number };
  if (Number(n) >= LINKS_PER_EMAIL_PER_HOUR) return "too-many";
  const token = randomToken();
  sql().addToken.run(sha256(token), email, now, now + TOKEN_MINUTES * 60 * 1000);
  return { link: `${publicUrl()}/signin/verify?token=${token}` };
}

/** Use a token: returns a new session's cookie value, or null if the link is invalid, used or expired. */
export function redeemToken(token: string, now = Date.now()): { sessionValue: string; user: User } | null {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const row = sql().useToken.get(now, sha256(token), now) as { email: string } | undefined;
  if (!row) return null;
  return startSession(userForEmail(row.email, now), now);
}

/** The account for a VERIFIED email address, created on first sign-in. */
export function userForEmail(email: string, now = Date.now()): User {
  sql().addUser.run(randomUUID(), email, now);
  const u = sql().userByEmail.get(email) as { id: string; email: string; created_at: number };
  return { id: u.id, email: u.email, createdAt: u.created_at };
}

/** Sign a user in: a new random session, stored only as a hash. Every sign-in method ends here. */
export function startSession(user: User, now = Date.now()): { sessionValue: string; user: User } {
  const sessionValue = randomToken();
  sql().pruneSessions.run(now);
  sql().addSession.run(sha256(sessionValue), user.id, now, now + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return { sessionValue, user };
}

/** The Set-Cookie header value for a new session. */
export function sessionSetCookie(value: string): string {
  const c = sessionCookie(value);
  return `${c.name}=${c.value}; Path=${c.path}; Max-Age=${c.maxAge}; HttpOnly; SameSite=Lax${c.secure ? "; Secure" : ""}`;
}

export function userForSession(value: string | undefined, now = Date.now()): User | null {
  if (!value || value.length > 100) return null;
  const r = sql().session.get(sha256(value), now) as { id: string; email: string; created_at: number } | undefined;
  return r ? { id: r.id, email: r.email, createdAt: r.created_at } : null;
}

export function endSession(value: string | undefined) {
  if (value) sql().endSession.run(sha256(value));
}

export function deleteAccount(userId: string) {
  sql().unlinkScans.run(userId);
  sql().unlinkSites.run(userId);
  sql().deleteUser.run(userId);
}

/** The signed-in user for this request (server components and route handlers). */
export async function currentUser(): Promise<User | null> {
  return userForSession((await cookies()).get(SESSION_COOKIE)?.value);
}

export const sessionCookie = (value: string) => ({
  name: SESSION_COOKIE,
  value,
  httpOnly: true,
  secure: publicUrl().startsWith("https://"),
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 24 * 60 * 60,
});

/**
 * Extra protection for anything that changes data: the request must come
 * from our own pages. Browsers always send Origin on POST; another site's
 * form would carry its own origin. (SameSite=Lax already stops the cookie
 * being sent; this is a second, independent lock.)
 */
export function fromOurSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin === publicUrl();
}
