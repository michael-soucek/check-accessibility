// Page metadata in one place: title, description, canonical link and the
// share-card (Open Graph / Twitter) tags, which Next.js doesn't copy from the
// title by itself. A page that sets its own openGraph also loses the root
// share image (src/app/opengraph-image.png), so it's named here again.
import type { Metadata } from "next";
import { SITE_NAME } from "./site";

const SHARE_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Accessibility Checker: free WCAG checker for websites and PDFs. See where each problem is and how to fix it.",
};

/** Google shows about 60 characters of a title before cutting it off. */
export const TITLE_MAX = 60;

/** The first candidate that fits in TITLE_MAX characters (or the shortest, if none does). */
export function firstFit(...candidates: string[]): string {
  return candidates.find((c) => c.length <= TITLE_MAX) ?? [...candidates].sort((a, b) => a.length - b.length)[0];
}

export function pageMeta({ title, description, path, absolute = false }: { title: string; description: string; path: string; absolute?: boolean }): Metadata {
  // The layout adds " | Accessibility Checker" to page titles. Only when it
  // still fits: the page's own words matter more than the brand.
  const branded = `${title} | ${SITE_NAME}`;
  const useAbsolute = absolute || branded.length > TITLE_MAX;
  return {
    title: useAbsolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", locale: "en_US", images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}
