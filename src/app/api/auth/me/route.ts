// GET /api/auth/me  - is this browser signed in? Lets every public page be
// built once as static HTML: the header asks here instead of reading the
// session cookie while rendering. Returns nothing personal.
import { currentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  return Response.json({ signedIn: Boolean(user) }, { headers: { "Cache-Control": "private, no-store" } });
}
