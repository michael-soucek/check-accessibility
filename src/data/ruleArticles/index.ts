// All fix guide articles, keyed by axe-core rule id. Server-only: the /rules pages
// import it; the scan report and the extension only use the short guides in src/lib/fixes.ts.
import type { RuleArticle } from "./types";
import { ARTICLES_BUTTONS } from "./buttons";
import { ARTICLES_IMAGES_FORMS } from "./images-forms";
import { ARTICLES_STRUCTURE } from "./structure";
import { ARTICLES_ARIA } from "./aria";
import { ARTICLES_TARGETS_MEDIA_TABLES } from "./targets-media-tables";

export type { RuleArticle } from "./types";

export const RULE_ARTICLES: Record<string, RuleArticle> = {
  ...ARTICLES_BUTTONS,
  ...ARTICLES_IMAGES_FORMS,
  ...ARTICLES_STRUCTURE,
  ...ARTICLES_ARIA,
  ...ARTICLES_TARGETS_MEDIA_TABLES,
};
