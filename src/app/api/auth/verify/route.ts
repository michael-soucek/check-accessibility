// POST /api/auth/verify  (form field: token)  - use a sign-in link.
//
// Why POST and not just opening the link? Some email systems (Outlook's
// "Safe Links", corporate scanners) open every link in an email to check it
// for viruses. If opening the link signed you in, the scanner would use up
// your one-time link before you clicked it. So the link opens a page with a
// "Sign in" button, and only pressing it (a POST) uses the token.

import { redeemToken, sessionCookie, publicUrl } from "@/server/auth";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  const result = redeemToken(token);
  if (!result) return Response.redirect(`${publicUrl()}/signin?expired=1`, 303);
  const res = new Response(null, { status: 303, headers: { Location: `${publicUrl()}/account` } });
  const c = sessionCookie(result.sessionValue);
  res.headers.append(
    "Set-Cookie",
    `${c.name}=${c.value}; Path=${c.path}; Max-Age=${c.maxAge}; HttpOnly; SameSite=Lax${c.secure ? "; Secure" : ""}`,
  );
  return res;
}
