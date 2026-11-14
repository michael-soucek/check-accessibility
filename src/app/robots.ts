// /robots.txt  - what search engines may crawl.
// Scan and site results (/scans/, /sites/) are NOT blocked here on purpose:
// they say noindex themselves, and a crawler can only see that tag if it's
// allowed to fetch the page. Blocking them would let a shared results link be
// listed by address alone. Accounts and the API stay blocked.

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/signin/verify"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
