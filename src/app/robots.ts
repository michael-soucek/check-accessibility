// /robots.txt  - what search engines may crawl.
// People's scan results, accounts and the API stay out of search results
// (the result pages also say noindex themselves).

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/scans/", "/sites/", "/account", "/signin/verify"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
