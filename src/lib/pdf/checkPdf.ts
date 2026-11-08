// Checks a PDF for accessibility problems. Runs in the BROWSER (the file
// never leaves the user's computer) and in Node (CLI and tests); the caller
// opens the file with pdf.js and hands us the document.
//
// What a screen reader needs from a PDF is mostly invisible on screen:
// "tags" (a hidden outline saying "this is a heading, this is a table, this
// image means X"), a language, a title. So most checks read that hidden layer.
//
// Each check names the WCAG success criterion it tests and the W3C technique
// (PDF1, PDF16 ...) that explains how to pass it. Same honesty rule as the
// web checker: we can prove problems, never that the document conforms.

import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import data from "../../data/wcag-criteria.json" with { type: "json" };
import type { Level } from "../levels";
import { score, type Impact, type Score } from "../score";

export type PdfStatus =
  | "pass"
  | "fail"
  | "review" // something a person should look at; not counted in the score
  | "not-applicable" // nothing to check, e.g. no tables
  | "blocked"; // can't be checked because the PDF has no tags

export type Basis = "WCAG" | "PDF/UA" | "best-practice";

export type PdfCriterion = { num: string; name: string; level: Level; url: string };
export type Technique = { id: string; title: string; url: string };
export type Finding = { page: number; where: string };

export type PdfCheck = {
  id: string;
  title: string; // what the check looks for, e.g. "Images have alternative text"
  status: PdfStatus;
  impact: Impact;
  basis: Basis;
  criteria: PdfCriterion[];
  technique: Technique | null;
  result: string; // what we found, in plain words
  fix: string; // how to fix it, in plain words
  findings: Finding[]; // exactly where, when it's about specific things
};

export type ManualCheck = { title: string; how: string; criteria: PdfCriterion[] };

export type PdfReport = {
  fileName: string;
  fileSize: number;
  pages: number;
  pagesChecked: number;
  title: string | null;
  lang: string | null;
  tagged: boolean;
  claimsPdfUa: boolean; // the file SAYS it follows PDF/UA (we don't verify the claim)
  producer: string | null; // the software that made it, useful for fixing
  checkedAt: string;
  verdict: string;
  score: Score;
  checks: PdfCheck[];
  manual: ManualCheck[];
};

export const MAX_PAGES = 500; // big enough for real documents, small enough to stay fast in a browser
const BOOKMARKS_FROM_PAGES = 21; // our threshold: longer documents need bookmarks to navigate
const FINDINGS_KEPT = 50;

// ---- WCAG + technique lookups ---------------------------------------------

const CRITERIA = new Map(data.criteria.map((c) => [c.num, c]));
function sc(...nums: string[]): PdfCriterion[] {
  return nums.map((n) => {
    const c = CRITERIA.get(n)!;
    return { num: c.num, name: c.name, level: c.level as Level, url: c.understandingUrl };
  });
}
const TECHNIQUES: Record<string, string> = {
  PDF1: "Applying text alternatives to images with the Alt entry",
  PDF2: "Creating bookmarks in PDF documents",
  PDF3: "Ensuring correct tab and reading order",
  PDF4: "Hiding decorative images with the Artifact tag",
  PDF6: "Using table elements for table markup",
  PDF7: "Performing OCR on a scanned PDF document",
  PDF9: "Providing headings by marking content with heading tags",
  PDF11: "Providing links and link text using Link annotations and /Link tags",
  PDF12: "Providing name, role, value information for form fields",
  PDF16: "Setting the default language using the /Lang entry",
  PDF18: "Specifying the document title using the Title entry",
  PDF21: "Using List tags for lists",
};
const tech = (id: string): Technique => ({
  id,
  title: TECHNIQUES[id],
  url: `https://www.w3.org/WAI/WCAG22/Techniques/pdf/${id}`,
});

// ---- Reading the PDF --------------------------------------------------------

// pdf.js returns some dictionaries as a Map and some as a plain object.
function field(obj: unknown, key: string): unknown {
  if (!obj) return undefined;
  if (obj instanceof Map) return obj.get(key);
  return (obj as Record<string, unknown>)[key];
}
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const quote = (s: string, max = 60) => `“${s.length > max ? s.slice(0, max - 1) + "…" : s}”`;

type Node = { role?: string; alt?: string; children?: Node[]; type?: string; id?: string };

/** The page's visible text, plus the text inside each tagged piece of content. */
async function readText(page: PDFPageProxy) {
  const tc = await page.getTextContent({ includeMarkedContent: true });
  const byId = new Map<string, string>();
  const stack: (string | null)[] = [];
  let all = "";
  for (const item of tc.items as { type?: string; id?: string; str?: string; hasEOL?: boolean }[]) {
    if (item.type === "beginMarkedContentProps" || item.type === "beginMarkedContent") stack.push(item.id ?? null);
    else if (item.type === "endMarkedContent") stack.pop();
    else if (typeof item.str === "string") {
      const piece = item.str + (item.hasEOL ? " " : ""); // a line break between words is a space
      all += piece;
      const id = stack.findLast((x) => x);
      if (id) byId.set(id, (byId.get(id) ?? "") + piece);
    }
  }
  return { text: all, byId, lang: str(tc.lang) };
}

function textOf(node: Node, byId: Map<string, string>): string {
  if (node.type === "content" && node.id) return byId.get(node.id) ?? "";
  return (node.children ?? []).map((c) => textOf(c, byId)).join(" ").replace(/\s+/g, " ").trim();
}

const HEADING = /^H([1-6])?$/;

// Form fields, read with pdf-lib rather than pdf.js: pdf.js only sees a
// tooltip stored on the field's on-page box, but it's often stored on the
// field itself (always, for radio button groups). Missing it would report
// fields that ARE labelled as failures.
async function formFields(
  bytes: Uint8Array,
  taggedNames: Set<string>,
): Promise<{ total: number; unnamed: Finding[]; xfa: boolean } | null> {
  try {
    const { PDFDict, PDFDocument, PDFName, PDFNumber, PDFSignature } = await import("pdf-lib");
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    // XFA: Adobe's older form layer, removed from the PDF standard in PDF 2.0.
    // Only Acrobat reads it. Note it, then drop it from our in-memory copy
    // (pdf-lib can't read it and would print a warning).
    const acro = pdf.catalog.lookupMaybe(PDFName.of("AcroForm"), PDFDict);
    const xfa = Boolean(acro?.has(PDFName.of("XFA")));
    acro?.delete(PDFName.of("XFA"));
    // Which page each annotation (form field box) is on.
    const pageOf = new Map<string, number>();
    pdf.getPages().forEach((p, i) => {
      const annots = p.node.Annots();
      for (let j = 0; annots && j < annots.size(); j++) pageOf.set(String(annots.get(j)), i + 1);
    });
    const TU = PDFName.of("TU");
    const hidden = (d: { get(k: ReturnType<typeof PDFName.of>): unknown }) => {
      const f = d.get(PDFName.of("F"));
      return f instanceof PDFNumber && (f.asNumber() & 2) !== 0; // flag 2 = hidden
    };
    let total = 0;
    const unnamed: Finding[] = [];
    for (const f of pdf.getForm().getFields()) {
      if (f instanceof PDFSignature) continue;
      const widgets = f.acroField.getWidgets().filter((w) => !hidden(w.dict));
      if (!widgets.length) continue;
      total++;
      // A name can be a tooltip (TU) on the field or its box, or Alt text on
      // the <Form> tag around the box (pdf.js ids look like "935R").
      const refs = widgets.map((w) => pdf.context.getObjectRef(w.dict));
      const named =
        f.acroField.dict.has(TU) ||
        widgets.some((w) => w.dict.has(TU)) ||
        refs.some((r) => r && taggedNames.has(`${r.objectNumber}R${r.generationNumber || ""}`));
      if (!named) {
        const ref = refs[0];
        unnamed.push({ page: (ref && pageOf.get(String(ref))) || 0, where: `Form field ${quote(f.getName() || "(unnamed)")}` });
      }
    }
    return { total, unnamed, xfa };
  } catch {
    return null; // unreadable form structure: report "no form fields found" rather than fail the whole check
  }
}

// ---- The check --------------------------------------------------------------

export async function checkPdf(
  doc: PDFDocumentProxy,
  file: { name: string; size: number; onPage?: (page: number, of: number) => void },
): Promise<PdfReport> {
  const pages = doc.numPages;
  const pagesChecked = Math.min(pages, MAX_PAGES);

  const [meta, markInfo, prefs, outline, perms] = await Promise.all([
    doc.getMetadata().catch(() => null),
    doc.getMarkInfo().catch(() => null),
    doc.getViewerPreferences().catch(() => null),
    doc.getOutline().catch(() => null),
    doc.getPermissions().catch(() => null),
  ]);
  const info = meta?.info ?? {};
  const xmp = meta?.metadata;
  const title = str(field(info, "Title")) ?? str(xmp?.get("dc:title"));
  const claimsPdfUa = Boolean(str(xmp?.get("pdfuaid:part")));
  const producer = str(field(info, "Producer")) ?? str(field(info, "Creator"));

  // Walk every page: text, tags (structure tree), form fields.
  let lang: string | null = null;
  let anyTags = false;
  const noText: number[] = [];
  const figuresNoAlt: Finding[] = [];
  let figures = 0;
  const tablesNoHeaders: Finding[] = [];
  let tables = 0;
  const headings: { level: number | null; text: string; page: number }[] = [];
  const taggedFieldNames = new Set<string>(); // form field boxes whose <Form> tag has Alt text
  let lastHeading: string | null = null;
  const near = () => (lastHeading ? `after the heading ${quote(lastHeading)}` : "before the first heading");

  for (let n = 1; n <= pagesChecked; n++) {
    file.onPage?.(n, pagesChecked);
    const page = await doc.getPage(n);
    const t = await readText(page);
    lang ??= t.lang;
    if (!t.text.trim()) noText.push(n);

    const tree = (await page.getStructTree().catch(() => null)) as Node | null;
    if (tree?.children?.length) anyTags = true;
    let figOnPage = 0;
    const walk = (node: Node) => {
      const role = node.role ?? "";
      const h = HEADING.exec(role);
      if (h) {
        const text = textOf(node, t.byId);
        headings.push({ level: h[1] ? Number(h[1]) : null, text, page: n });
        if (text) lastHeading = text;
      } else if (role === "Figure") {
        figures++;
        figOnPage++;
        if (!str(node.alt)) figuresNoAlt.push({ page: n, where: `Image ${figOnPage} on the page, ${near()}` });
      } else if (role === "Form" && str(node.alt)) {
        for (const c of node.children ?? [])
          if (c.type === "annotation" && c.id) taggedFieldNames.add(c.id.replace(/^pdfjs_internal_id_/, ""));
      } else if (role === "Table") {
        tables++;
        const hasTh = (x: Node): boolean => x.role === "TH" || (x.children ?? []).some(hasTh);
        if (!hasTh(node)) {
          // Name the table by its caption if it has one, else by its first words.
          const caption = (node.children ?? []).find((c) => c.role === "Caption");
          const name = caption ? textOf(caption, t.byId) : "";
          const first = name ? "" : textOf(node, t.byId);
          tablesNoHeaders.push({
            page: n,
            where: name ? `Table ${quote(name)}, ${near()}` : `Table ${near()}${first ? `, starting ${quote(first, 40)}` : ""}`,
          });
        }
      }
      for (const c of node.children ?? []) walk(c);
    };
    if (tree) walk(tree);

    page.cleanup();
  }

  const tagged = Boolean(field(markInfo, "Marked")) && anyTags;
  const form = await formFields(await doc.getData(), taggedFieldNames);
  const fields = form?.total ?? 0;
  const fieldsNoName = form?.unnamed ?? [];
  const checks: PdfCheck[] = [];
  const add = (c: Omit<PdfCheck, "findings"> & { findings?: Finding[] }) =>
    checks.push({ ...c, findings: (c.findings ?? []).slice(0, FINDINGS_KEPT) });
  const ifTagged = (status: PdfStatus): PdfStatus => (tagged ? status : "blocked");
  const blockedText = "Can't be checked: the PDF has no tags (see the first check).";
  const pageList = (ps: number[]) => (ps.length > 12 ? `${ps.slice(0, 12).join(", ")} and ${ps.length - 12} more` : ps.join(", "));

  // 1. Tags: without them a screen reader gets one long unstructured stream.
  add({
    id: "tagged",
    title: "The PDF is tagged",
    status: tagged ? "pass" : "fail",
    impact: "critical",
    basis: "WCAG",
    criteria: sc("1.3.1", "4.1.2"),
    technique: null,
    result: tagged
      ? "The PDF has tags, the hidden structure screen readers use."
      : "The PDF has no tags. Screen readers can’t tell headings, lists, tables or images apart, and can’t read image descriptions.",
    fix: "Turn on tagging when you export. In Word: File › Save As › PDF › Options › “Document structure tags for accessibility”. In InDesign: “Create Tagged PDF”. For an existing PDF, Acrobat Pro: Accessibility › Autotag Document, then check the result.",
  });

  // 2. Real text, not a picture of text (a scan).
  const scanned = noText.length === pagesChecked;
  add({
    id: "real-text",
    title: "The text is real text, not a scanned image",
    status: noText.length === 0 ? "pass" : scanned ? "fail" : "review",
    impact: "critical",
    basis: "WCAG",
    criteria: sc("1.1.1", "1.4.5"),
    technique: tech("PDF7"),
    result:
      noText.length === 0
        ? "Every page contains selectable text."
        : scanned
          ? "No page contains any text. This looks like a scan: to a screen reader the document is blank."
          : `${noText.length} page${noText.length === 1 ? " has" : "s have"} no text: ${pageList(noText)}. Fine if they are blank or only pictures; a problem if they are scanned text.`,
    fix: "Run OCR (text recognition) to turn the scanned images into real text. Acrobat Pro: Scan & OCR › Recognize Text. Better: export again from the original Word or design file.",
    findings: scanned ? [] : noText.map((p) => ({ page: p, where: "Whole page: no text found" })),
  });

  // 3. Title, and the viewer showing it instead of the file name.
  const fileNameLike = title && /\.(docx?|pdf|indd|pptx?|xlsx?)$|^untitled\b|^microsoft (word|powerpoint)/i.test(title);
  add({
    id: "title",
    title: "The document has a title",
    status: !title ? "fail" : fileNameLike ? "review" : "pass",
    impact: "serious",
    basis: "WCAG",
    criteria: sc("2.4.2"),
    technique: tech("PDF18"),
    result: !title
      ? "There is no document title, so screen readers announce the file name instead."
      : fileNameLike
        ? `The title is ${quote(title)}, which looks like a file name rather than a description.`
        : `The title is ${quote(title)}.`,
    fix: "Set a title that says what the document is. Word: File › Info › Properties › Title. Acrobat: File › Properties › Description › Title.",
  });
  const showsTitle = field(prefs, "DisplayDocTitle") === true;
  add({
    id: "display-title",
    title: "PDF viewers show the title, not the file name",
    status: showsTitle ? "pass" : "fail",
    impact: "moderate",
    basis: "WCAG",
    criteria: sc("2.4.2"),
    technique: tech("PDF18"),
    result: showsTitle
      ? "The PDF tells viewers to show its title in the window."
      : "Viewers will show the file name (e.g. “report_final_v3.pdf”) in the window and tab, not the title.",
    fix: "Acrobat: File › Properties › Initial View › Show: Document Title. Word sets this automatically when you export with a title.",
  });

  // 4. Language: screen readers pick the voice and pronunciation from it.
  const langOk = lang && /^[a-z]{2,3}(-[a-z0-9]{1,8})*$/i.test(lang);
  add({
    id: "language",
    title: "The document language is set",
    status: langOk ? "pass" : "fail",
    impact: "serious",
    basis: "WCAG",
    criteria: sc("3.1.1"),
    technique: tech("PDF16"),
    result: langOk
      ? `The language is “${lang}”.`
      : lang
        ? `The language is set to “${lang}”, which is not a valid language code.`
        : "No language is set, so screen readers may read it with the wrong pronunciation.",
    fix: "Set the language, e.g. “en-GB” or “de”. Acrobat: File › Properties › Advanced › Reading Options › Language. Word uses the language of the text when you export.",
  });

  // 5. Images need a text alternative (or must be marked decorative).
  add({
    id: "figure-alt",
    title: "Images have alternative text",
    status: ifTagged(figures === 0 ? "not-applicable" : figuresNoAlt.length ? "fail" : "pass"),
    impact: "critical",
    basis: "WCAG",
    criteria: sc("1.1.1"),
    technique: tech("PDF1"),
    result: !tagged
      ? blockedText
      : figures === 0
        ? "No tagged images were found."
        : figuresNoAlt.length
          ? `${figuresNoAlt.length} of ${figures} tagged image${figures === 1 ? " has" : "s have"} no alternative text.`
          : `All ${figures} tagged images have alternative text. Check that it describes each image well.`,
    fix: "Give each image a short description of what it shows or means. Word: right-click the image › View Alt Text. Acrobat: Accessibility › Set Alternate Text. Purely decorative images should be marked as artifacts (decorative) instead.",
    findings: figuresNoAlt,
  });

  // 6. Tables need header cells so each cell can be read with its column/row name.
  add({
    id: "table-headers",
    title: "Tables have header cells",
    status: ifTagged(tables === 0 ? "not-applicable" : tablesNoHeaders.length ? "fail" : "pass"),
    impact: "serious",
    basis: "WCAG",
    criteria: sc("1.3.1"),
    technique: tech("PDF6"),
    result: !tagged
      ? blockedText
      : tables === 0
        ? "No tagged tables were found."
        : tablesNoHeaders.length
          ? `${tablesNoHeaders.length} of ${tables} table${tables === 1 ? " has" : "s have"} no header cells (TH).`
          : `All ${tables} tables have header cells.`,
    fix: "Mark the first row (and/or column) as headers. Word: select the row › Table Properties › Row › “Repeat as header row”. Acrobat: Accessibility › Table Editor.",
    findings: tablesNoHeaders,
  });

  // 7. Headings let screen reader users jump through the document.
  const skips: Finding[] = [];
  let prev = 0;
  for (const h of headings) {
    if (h.level && prev && h.level > prev + 1)
      skips.push({ page: h.page, where: `Heading ${quote(h.text || "(empty)")} is level ${h.level}, after a level ${prev}` });
    if (h.level) prev = h.level;
  }
  add({
    id: "headings",
    title: "Headings are tagged",
    status: ifTagged(headings.length === 0 ? (pages > 1 ? "review" : "not-applicable") : skips.length ? "review" : "pass"),
    impact: "moderate",
    basis: "WCAG",
    criteria: sc("1.3.1", "2.4.6"),
    technique: tech("PDF9"),
    result: !tagged
      ? blockedText
      : headings.length === 0
        ? "No headings are tagged. If the document has visual headings, screen reader users can’t jump between them."
        : skips.length
          ? `${headings.length} headings tagged, but ${skips.length} skip a level (e.g. level 1 straight to level 3). Check the outline makes sense.`
          : `${headings.length} headings tagged, in a sensible order.`,
    fix: "Use real heading styles (Heading 1, Heading 2 …) in Word or InDesign rather than just bold, large text. In Acrobat: fix the tags in the Tags panel.",
    findings: skips,
  });

  // 8. Form fields need a name a screen reader can announce.
  add({
    id: "form-fields",
    title: "Form fields have accessible names",
    // With an XFA layer, Acrobat may still announce names we can't see: say "review", not "fail".
    status: fields === 0 ? "not-applicable" : fieldsNoName.length ? (form?.xfa ? "review" : "fail") : "pass",
    impact: "critical",
    basis: "WCAG",
    criteria: sc("1.3.1", "4.1.2"),
    technique: tech("PDF12"),
    result:
      fields === 0
        ? "No form fields were found."
        : fieldsNoName.length
          ? `${fieldsNoName.length} of ${fields} form field${fields === 1 ? " has" : "s have"} no accessible name (no tooltip, no tag description). Screen readers announce just “edit text”.` +
            (form?.xfa
              ? " This file also has an Adobe XFA form layer, which may hold names that only Acrobat reads; Chrome, Edge, Preview and other readers ignore XFA (it was dropped from the PDF standard in PDF 2.0). Test it with a screen reader outside Acrobat."
              : "")
          : `All ${fields} form fields have accessible names.`,
    fix: "Acrobat: Prepare Form › right-click the field › Properties › General › Tooltip. Write what the field is for, e.g. “Date of birth (DD/MM/YYYY)”.",
    findings: fieldsNoName,
  });

  // 9. Bookmarks (our best-practice threshold, not a WCAG failure).
  const hasOutline = Boolean(outline?.length);
  add({
    id: "bookmarks",
    title: "Long documents have bookmarks",
    status: pages < BOOKMARKS_FROM_PAGES ? "not-applicable" : hasOutline ? "pass" : "fail",
    impact: "minor",
    basis: "best-practice",
    criteria: [],
    technique: tech("PDF2"),
    result:
      pages < BOOKMARKS_FROM_PAGES
        ? `${pages} page${pages === 1 ? "" : "s"}: short enough not to need bookmarks${hasOutline ? " (it has them anyway)" : ""}.`
        : hasOutline
          ? "The document has bookmarks."
          : `${pages} pages and no bookmarks, so the only way to find a section is to scroll.`,
    fix: "Word: File › Save As › PDF › Options › “Create bookmarks using: Headings”.",
  });

  // 10. Security settings mustn't lock out assistive technology.
  const blocksAT = perms !== null && !new Set(perms as Iterable<number>).has(0x200);
  add({
    id: "permissions",
    title: "Security settings allow screen readers",
    status: blocksAT ? "fail" : "pass",
    impact: "serious",
    basis: "PDF/UA",
    criteria: [],
    technique: null,
    result: blocksAT
      ? "The PDF is protected in a way that tells software not to extract text for accessibility. Some screen readers will refuse to read it."
      : perms === null
        ? "No copy or extraction restrictions."
        : "The PDF has restrictions, but still allows text extraction for accessibility.",
    fix: "Acrobat: File › Properties › Security, and allow “Enable text access for screen reader devices”, or remove the restrictions.",
  });

  // Score: same formula as web pages (score.ts). Only WCAG checks that passed or failed count.
  const pdfScore = score(
    checks
      .filter((c) => c.basis === "WCAG" && (c.status === "pass" || c.status === "fail"))
      .map((c) => ({
        ruleId: c.id,
        title: c.title,
        impact: c.impact,
        failed: c.status === "fail",
        elements: c.findings.length || (c.status === "fail" ? 1 : 0),
      })),
  );

  const failing = checks.filter((c) => c.basis === "WCAG" && c.status === "fail");
  const verdict = failing.length
    ? `Not accessible yet: ${failing.length} WCAG check${failing.length === 1 ? "" : "s"} failed. Fix those first, then do the manual checks below.`
    : "No automated WCAG failures, but this is not a certificate: a person still needs to do the manual checks below.";

  return {
    fileName: file.name,
    fileSize: file.size,
    pages,
    pagesChecked,
    title,
    lang,
    tagged,
    claimsPdfUa,
    producer,
    checkedAt: new Date().toISOString(),
    verdict,
    score: pdfScore,
    checks,
    manual: MANUAL,
  };
}

// What no automated check can judge. A person has to look.
const MANUAL: ManualCheck[] = [
  {
    title: "Reading order is logical",
    how: "Read it with a screen reader, or use Acrobat’s Reading Order tool: columns, sidebars and captions should come in the order a sighted reader would follow.",
    criteria: sc("1.3.2", "2.4.3"),
  },
  {
    title: "Alternative text actually describes each image",
    how: "Read each description without looking at the image. Would you understand what it shows or why it’s there?",
    criteria: sc("1.1.1"),
  },
  {
    title: "Decorative images are hidden from screen readers",
    how: "Borders, background shapes and ornaments should be artifacts, not tagged figures (technique PDF4).",
    criteria: sc("1.1.1"),
  },
  {
    title: "Text has enough colour contrast",
    how: "Check text colours against their background: at least 4.5:1, or 3:1 for large text.",
    criteria: sc("1.4.3"),
  },
  {
    title: "Colour isn’t the only way information is shown",
    how: "Charts and labels shouldn’t depend on colour alone, e.g. “required fields are red”.",
    criteria: sc("1.4.1"),
  },
  {
    title: "Link text makes sense",
    how: "Each link should say where it goes (“2025 annual report”), not “click here” (technique PDF11).",
    criteria: sc("2.4.4"),
  },
  {
    title: "Lists are tagged as lists",
    how: "Bulleted and numbered lists should use list tags so screen readers announce “list, 5 items” (technique PDF21).",
    criteria: sc("1.3.1"),
  },
  {
    title: "Headings describe their section",
    how: "Each heading should tell the reader what the section is about.",
    criteria: sc("2.4.6"),
  },
];
