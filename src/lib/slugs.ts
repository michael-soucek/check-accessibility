// Addresses of our explainer pages. Kept tiny and free of server-only imports,
// so the report (which also renders in the browser) can link to them.
import { SITE_URL } from "./site";

/** "1.4.3" + W3C's id "contrast-minimum" -> "1-4-3-contrast-minimum". */
export const criterionSlug = (num: string, w3cId: string) => `${num.replaceAll(".", "-")}-${w3cId}`;

/** Same slug, from W3C's Understanding URL (saved reports carry the URL, not the id). */
export function criterionSlugFromUrl(num: string, understandingUrl: string) {
  const id = /\/([a-z0-9-]+)\.html$/.exec(understandingUrl)?.[1];
  return id ? criterionSlug(num, id) : null;
}

// Absolute, because the command-line tool writes the report to a file on disk.
export const ruleUrl = (ruleId: string) => `${SITE_URL}/rules/${ruleId}`;
export const criterionUrl = (slug: string) => `${SITE_URL}/wcag/${slug}`;
