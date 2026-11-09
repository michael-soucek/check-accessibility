// GET /api/auth/oauth/google (or /github)  - step 1: off to Google/GitHub.

import { publicUrl } from "@/server/auth";
import { isProvider, startOAuth, STATE_COOKIE } from "@/server/oauth";

export async function GET(_req: Request, ctx: RouteContext<"/api/auth/oauth/[provider]">) {
  const { provider } = await ctx.params;
  const started = isProvider(provider) ? startOAuth(provider) : null;
  if (!started) return Response.redirect(`${publicUrl()}/signin`, 303);
  const secure = publicUrl().startsWith("https://") ? "; Secure" : "";
  return new Response(null, {
    status: 303,
    headers: {
      Location: started.redirect,
      // 10 minutes to finish at Google/GitHub. SameSite=Lax still sends it when
      // they redirect you back (a normal top-level link), but not on other sites' forms.
      "Set-Cookie": `${STATE_COOKIE}=${started.cookie}; Path=/api/auth; Max-Age=600; HttpOnly; SameSite=Lax${secure}`,
    },
  });
}
