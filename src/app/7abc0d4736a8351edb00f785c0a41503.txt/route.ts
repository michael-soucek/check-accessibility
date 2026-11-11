// IndexNow key file: proves to Bing and the other IndexNow engines that we own
// checkaccessibility.org, so scripts/indexnow.mjs can tell them about new pages.

export const dynamic = "force-static";

export function GET() {
  return new Response("7abc0d4736a8351edb00f785c0a41503", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
