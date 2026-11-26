// Data for the explainer pages (/rules, /wcag). Server-only: reads axe-core's
// rule list. Everything here is derived from material the scanner already
// uses (our fix guides, W3C's criteria data, axe's rule metadata, our manual
// test steps), so the pages and the reports can't say different things.

import axe from "axe-core";
import { FIXES, type FixGuide } from "./fixes";
import { AXE_RULES, CRITERIA, criteriaInScope, automatableCriteria, type Criterion } from "./wcag";
import { criterionSlug } from "./slugs";
import { MANUAL_TESTS, type ManualTest } from "../data/manualTests";
import { RULE_ARTICLES, type RuleArticle } from "../data/ruleArticles";

// Friendly names for axe's rule categories (its "cat.*" tags).
const CATEGORY_NAME: Record<string, string> = {
  "text-alternatives": "Images and text alternatives",
  color: "Colour and contrast",
  "name-role-value": "Names of links, buttons and controls",
  forms: "Forms",
  aria: "ARIA",
  language: "Language",
  "sensory-and-visual-cues": "Zoom and touch targets",
  structure: "Page structure and lists",
  keyboard: "Keyboard",
  tables: "Tables",
  parsing: "IDs and markup",
  semantics: "Headings and landmarks",
  "time-and-media": "Time and media",
};

export type RulePage = {
  id: string;
  title: string; // axe's short description, e.g. "Images must have alternative text"
  description: string; // axe's longer description
  helpUrl: string; // Deque University
  category: string;
  bestPractice: boolean;
  guide: FixGuide;
  /** The long form for the page (what the message means, how to find and fix it). */
  article?: RuleArticle;
  criteria: CriterionPage[];
};

export type CriterionPage = Criterion & {
  slug: string;
  manual?: ManualTest;
  /** Trusted axe rules that test part of this criterion (empty = a person must check it). */
  rules: { id: string; title: string; hasPage: boolean; helpUrl: string }[];
};

const axeMeta = new Map(axe.getRules().map((r) => [r.ruleId, r]));
const trusted = new Map(AXE_RULES.map((r) => [r.ruleId, r]));

export const CRITERION_PAGES: CriterionPage[] = CRITERIA.map((c) => ({
  ...c,
  slug: criterionSlug(c.num, c.id),
  manual: MANUAL_TESTS[c.num],
  rules: AXE_RULES.filter((r) => r.criteria.includes(c.num)).map((r) => {
    const m = axeMeta.get(r.ruleId);
    return { id: r.ruleId, title: m?.help ?? r.ruleId, hasPage: r.ruleId in FIXES, helpUrl: m?.helpUrl ?? "" };
  }),
}));

const byNum = new Map(CRITERION_PAGES.map((c) => [c.num, c]));
const bySlug = new Map(CRITERION_PAGES.map((c) => [c.slug, c]));
export const criterionPage = (slug: string) => bySlug.get(slug);

export const RULE_PAGES: RulePage[] = Object.entries(FIXES)
  .filter(([id]) => trusted.has(id)) // only rules the scanner actually runs
  .map(([id, guide]) => {
    const m = axeMeta.get(id)!;
    const info = trusted.get(id)!;
    const cat = m.tags.find((t) => t.startsWith("cat."))?.slice(4) ?? "";
    return {
      id,
      title: m.help,
      description: m.description,
      helpUrl: m.helpUrl,
      category: CATEGORY_NAME[cat] ?? "Other",
      bestPractice: info.bestPractice,
      guide,
      article: RULE_ARTICLES[id],
      criteria: info.criteria.map((n) => byNum.get(n)).filter((c): c is CriterionPage => Boolean(c)),
    };
  });

const ruleById = new Map(RULE_PAGES.map((r) => [r.id, r]));
export const rulePage = (id: string) => ruleById.get(id);

/** Headline numbers for the explainer pages, computed, never typed in. */
export function coverageNumbers() {
  const all22 = criteriaInScope("2.2", "AAA").length;
  const aa22 = criteriaInScope("2.2", "AA").length;
  return {
    all22,
    auto22: automatableCriteria("2.2", "AAA").size,
    aa22,
    autoAa22: automatableCriteria("2.2", "AA").size,
    wcagRules: AXE_RULES.filter((r) => r.criteria.length > 0).length,
    axeVersion: axe.version,
  };
}

/** Cut text at a word boundary for a meta description. */
export function shorten(text: string, max = 155) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")) + "…";
}
