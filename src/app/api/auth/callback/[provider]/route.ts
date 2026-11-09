// GET /api/auth/callback/google (or /github)  - steps 2-4: back from the provider.

import { cookies } from "next/headers";
import { publicUrl, sessionSetCookie, startSession } from "@/server/auth";
import { checkState, identify, isProvider, STATE_COOKIE, userForIdentity } from "@/server/oauth";

export async function GET(request: Request, ctx: RouteContext<"/api/auth/callback/[provider]">) {
  const { provider } = await ctx.params;
  const url = new URL(request.url);
  // Always clear the one-use state cookie, whatever happens.
  const clearState = `${STATE_COOKIE}=; Path=/api/auth; Max-Age=0; HttpOnly; SameSite=Lax`;
  const redirect = (to: string, session?: string) => {
    const res = new Response(null, { status: 303, headers: { Location: `${publicUrl()}${to}` } });
    res.headers.append("Set-Cookie", clearState);
    if (session) res.headers.append("Set-Cookie", sessionSetCookie(session));
    return res;
  };
  const fail = (why: string) => redirect(`/signin?error=${why}`);
  if (!isProvider(provider)) return fail("oauth");
  if (url.searchParams.get("error")) return fail("cancelled"); // you pressed "Cancel" there

  const jar = await cookies();
  const verifier = checkState(provider, url.searchParams.get("state"), jar.get(STATE_COOKIE)?.value);
  const code = url.searchParams.get("code");
  if (!verifier || !code) return fail("oauth");

  try {
    const { subject, email } = await identify(provider, code, verifier);
    const { sessionValue } = startSession(userForIdentity(provider, subject, email));
    return redirect("/account", sessionValue);
  } catch (e) {
    console.error(`Sign-in with ${provider} failed:`, e instanceof Error ? e.message : e);
    return fail("oauth");
  }
}
