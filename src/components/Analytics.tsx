"use client";

// Cloudflare Web Analytics: visitor counts, top pages, referrers, countries.
// No cookies and no personal data, so no cookie banner is needed (GDPR).
//
// Loaded from the browser after the page renders, and NEVER on
// /signin/verify: that page's address contains a one-time sign-in token, and
// the analytics script reports the address of every page it runs on.

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const NEVER_ON = ["/signin/verify"];

export function Analytics({ token }: { token?: string }) {
  const path = usePathname();
  useEffect(() => {
    if (!token || NEVER_ON.some((p) => path.startsWith(p))) return;
    if (document.getElementById("cf-beacon")) return; // once per page load; it follows later navigations itself
    const s = document.createElement("script");
    s.id = "cf-beacon";
    s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", JSON.stringify({ token }));
    document.body.appendChild(s);
  }, [token, path]);
  return null;
}
