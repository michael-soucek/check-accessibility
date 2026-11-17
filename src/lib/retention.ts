// How long things are kept. One place, so the privacy policy (/privacy) and
// the code that actually deletes things can't drift apart.
export const KEEP_DAYS = 30; // anonymous scans: reports and screenshots are deleted after this
export const KEEP_DAYS_SIGNED_IN = 365; // scans started while signed in: an account is a promise to keep your history
export const SESSION_DAYS = 30; // a sign-in lasts this long in one browser
export const TOKEN_MINUTES = 15; // an emailed sign-in link expires after this
export const RATE_WINDOW_MINUTES = 10; // hashed visitor ids for the scan limit are kept this long
export const LINKS_PER_EMAIL_PER_HOUR = 3; // sign-in links per address per hour: stops someone flooding a stranger's inbox

// Page loads allowed against any one target site per hour, across all users
// (src/server/targetLimit.ts). Stated on /terms.
export const TARGET_MAX_PER_HOUR = 60;
