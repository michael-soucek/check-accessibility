// POST /api/auth/delete  (form field: confirm=DELETE)  - delete the account.
// The scans themselves stay (anyone with a link may still use it) but are no
// longer linked to you; your saved checklist answers are deleted.

import { cookies } from "next/headers";
import { currentUser, deleteAccount, fromOurSite, publicUrl, SESSION_COOKIE } from "@/server/auth";

export async function POST(request: Request) {
  if (!fromOurSite(request)) return new Response("Forbidden", { status: 403 });
  const user = await currentUser();
  if (!user) return Response.redirect(`${publicUrl()}/signin`, 303);
  const form = await request.formData().catch(() => null);
  if (form?.get("confirm") !== "DELETE") return Response.redirect(`${publicUrl()}/account?confirm=1`, 303);
  deleteAccount(user.id);
  (await cookies()).delete(SESSION_COOKIE);
  return Response.redirect(`${publicUrl()}/?deleted=1`, 303);
}
