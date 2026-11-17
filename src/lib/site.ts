// Site-wide settings.
export const SITE_NAME = "Accessibility Checker";
export const SITE_URL = "https://checkaccessibility.org"; // the public address (sitemap, canonical links)

// An inbox for visitors to write to, shown on /contact, /privacy and /terms.
// Use a site address (on checkaccessibility.org), never a personal one.
// Set to null to hide it if the inbox ever stops working.
export const CONTACT_EMAIL: string | null = "hello@checkaccessibility.org";

// Who runs the site (named in the privacy policy and terms).
export const OPERATOR = "Michael Soucek";

// Added to the scanner's user agent so site owners can see who visited and why.
export const SCANNER_UA_SUFFIX = "AccessibilityChecker/1.0 (+https://checkaccessibility.org/terms)";

// The pages about the site itself: linked from the footer and listed in the sitemap.
export const SITE_INFO_PAGES = [
  { path: "/about", name: "About" },
  { path: "/privacy", name: "Privacy" },
  { path: "/terms", name: "Terms" },
  { path: "/contact", name: "Contact" },
] as const;
