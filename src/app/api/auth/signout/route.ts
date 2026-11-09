// POST /api/auth/signout  - end this browser's session.

import { cookies } from "next/headers";
import { endSession, fromOurSite, publicUrl, SESSION_COOKIE } from "@/server/auth";

export async function POST(request: Request) {
  if (!fromOurSite(request)) return new Response("Forbidden", { status: 403 });
  const jar = await cookies();
  endSession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  return Response.redirect(`${publicUrl()}/`, 303);
}
