// Sending the sign-in email.
//
// We use Resend (resend.com), an email-sending service with a free plan, over
// its plain HTTPS API: no extra library. It needs two settings in the
// server's .env file:
//   RESEND_API_KEY  the key from Resend's dashboard
//   MAIL_FROM       e.g. "Accessibility Checker <signin@yourdomain.com>",
//                   on a domain verified in Resend
//
// Without them (on a laptop), the link is printed in the server log instead,
// so sign-in can be tested without sending real email.

export const mailConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.MAIL_FROM;
const devMode = () => process.env.NODE_ENV !== "production" || process.env.MAIL_LOG_LINKS === "1";

/** Is sign-in usable at all on this server? */
export const signInAvailable = () => mailConfigured() || devMode();

export async function sendSignInEmail(to: string, link: string): Promise<boolean> {
  if (!mailConfigured()) {
    if (!devMode()) return false;
    console.log(`\n[sign-in link for ${to}] ${link}\n`);
    return true;
  }
  const text = [
    "Here’s your link to sign in to the accessibility checker:",
    "",
    link,
    "",
    "It works once and expires in 15 minutes.",
    "If you didn’t ask for this, ignore this email: nobody can sign in without the link.",
  ].join("\n");
  const html = `<p>Here’s your link to sign in to the accessibility checker:</p>
<p><a href="${link}">Sign in</a></p>
<p>It works once and expires in 15 minutes.</p>
<p>If you didn’t ask for this, ignore this email: nobody can sign in without the link.</p>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject: "Your sign-in link", text, html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("Resend refused the email:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("Couldn't reach Resend:", e);
    return false;
  }
}
