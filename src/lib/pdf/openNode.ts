// Opening a PDF in Node (CLI and tests). The browser opens it in
// src/components/PdfChecker.tsx with the browser build of the same library.
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export async function openPdf(bytes: Uint8Array) {
  // Safety note: older pdf.js could compile code from inside a PDF (the
  // CVE-2024-4367 security hole abused that). pdf.js 6 removed that feature
  // entirely, so there's no option to switch off any more.
  return getDocument({ data: bytes, verbosity: 0 }).promise;
}
