// /sitemap.xml  - the public pages, for search engines. Add explainer pages here as they're written.
//
// lastModified is the date the page's content last changed, set by hand
// (not the build time, which would claim every page changed on every deploy).

import type { MetadataRoute } from "next";
import { CRITERION_PAGES, RULE_PAGES } from "@/lib/content";
import { SITE_INFO_PAGES, SITE_URL } from "@/lib/site";

const UPDATED = "2026-11-13"; // tools, fix guides, WCAG pages, methodology
const INFO_UPDATED = "2026-11-16"; // about, privacy, contact, terms
const GUIDES_UPDATED = "2026-11-26"; // fix guides rewritten as full articles; WCAG index FAQ; 3.1.6 pointer

const PAGES: { path: string; priority: number; lastModified: string }[] = [
  { path: "/", priority: 1, lastModified: UPDATED },
  { path: "/pdf", priority: 0.9, lastModified: UPDATED },
  { path: "/contrast-checker", priority: 0.9, lastModified: UPDATED },
  { path: "/rules", priority: 0.7, lastModified: GUIDES_UPDATED },
  { path: "/wcag", priority: 0.7, lastModified: GUIDES_UPDATED },
  { path: "/methodology", priority: 0.5, lastModified: UPDATED },
  ...RULE_PAGES.map((r) => ({ path: `/rules/${r.id}`, priority: 0.6, lastModified: GUIDES_UPDATED })),
  ...CRITERION_PAGES.map((c) => ({
    path: `/wcag/${c.slug}`,
    priority: 0.6,
    lastModified: c.num === "3.1.6" || c.rules.some((r) => r.hasPage) ? GUIDES_UPDATED : UPDATED,
  })),
  ...SITE_INFO_PAGES.map((p) => ({ path: p.path, priority: 0.3, lastModified: INFO_UPDATED })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: p.lastModified,
    changeFrequency: "monthly",
    priority: p.priority,
  }));
}
