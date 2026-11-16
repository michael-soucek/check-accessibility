// Site-wide settings.
export const SITE_NAME = "Accessibility Checker";
export const SITE_URL = "https://checkaccessibility.org"; // the public address (sitemap, canonical links)

// An inbox for visitors to write to, shown on /contact and /privacy. None is set
// up yet, so it's null and those pages say so instead of showing an address.
// Use a site address (e.g. on checkaccessibility.org), never a personal one.
export const CONTACT_EMAIL: string | null = null;

// The pages about the site itself: linked from the footer and listed in the sitemap.
export const SITE_INFO_PAGES = [
  { path: "/about", name: "About" },
  { path: "/privacy", name: "Privacy" },
  { path: "/contact", name: "Contact" },
] as const;
