// The long form of a fix guide, for its /rules/<id> page only. The scan report
// keeps using the short guide in src/lib/fixes.ts; this adds what a person who
// pasted an error message into a search engine needs: what the message means,
// how to find the element, the fix step by step, and the usual mistakes.
//
// Text in `backticks` is shown as code. Everything here is our own writing,
// checked against axe-core's rule code and W3C's Understanding documents.

export type RuleArticle = {
  /** Page <title>, at most 60 characters (a test checks). Usually the error message people search for. */
  title: string;
  /** Meta description, under 160 characters (a test checks). */
  description: string;
  /** The page heading. Usually the exact message Lighthouse prints, which is what most people paste. */
  h1: string;
  /** Lighthouse / PageSpeed Insights failure message, word for word (backticks kept as code). Omit if Lighthouse has no audit for this rule. */
  lighthouse?: string;
  /** Other wordings people may have seen, e.g. an older Lighthouse audit. Only real, verified messages. */
  otherMessages?: { tool: string; message: string }[];
  /** What the message means, in plain words. One string per paragraph. */
  meaning: string[];
  /** Who it affects and how, beyond the short guide's one sentence. One string per paragraph. */
  who: string[];
  /** How to find the failing element yourself (browser steps). */
  find: string[];
  /** How to fix it, step by step. */
  steps: string[];
  /** Small before/after code examples. */
  examples: { label: string; before: string; after: string }[];
  /** Common mistakes, false alarms, edge cases. */
  pitfalls?: string[];
  /** Other rule ids worth reading next (must have pages). */
  related?: string[];
};
