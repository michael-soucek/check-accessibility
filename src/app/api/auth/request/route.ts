// POST /api/auth/request  { email }  - email a sign-in link.

import { createSignInLink, fromOurSite, normalizeEmail } from "@/server/auth";
import { sendSignInEmail, signInAvailable } from "@/server/mail";
import { clientIp, rateLimit } from "@/server/rateLimit";

export async function POST(request: Request) {
  if (!fromOurSite(request)) return Response.json({ error: "Please use the sign-in form on this site." }, { status: 403 });
  if (!signInAvailable()) return Response.json({ error: "Sign-in isn’t switched on yet." }, { status: 503 });

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request wasn't valid JSON." }, { status: 400 });
  }
  const email = normalizeEmail(body.email);
  if (!email) return Response.json({ error: "Enter a valid email address, like name@example.com." }, { status: 400 });

  // Per visitor (a separate bucket from scans) AND per email address.
  if (rateLimit(`signin:${clientIp(request.headers)}`) > 0)
    return Response.json({ error: "Too many sign-in requests. Please wait a few minutes." }, { status: 429 });
  const made = createSignInLink(email);
  if (made === "too-many")
    return Response.json(
      { error: "We’ve already sent 3 links to that address in the last hour. Use the newest one, or wait a while." },
      { status: 429 },
    );

  if (!(await sendSignInEmail(email, made.link)))
    return Response.json({ error: "We couldn’t send the email just now. Please try again later." }, { status: 502 });
  return Response.json({ ok: true });
}
