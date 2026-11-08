"use client";

// The PDF checker, entirely in the browser: the user picks a file, pdf.js
// reads it right here, and the report appears below. The file is never
// uploaded. Good for privacy (contracts, medical letters), and it costs the
// server nothing. Websites can't be checked this way (a browser page isn't
// allowed to read other sites), but a file the user picks can be.
//
// Accessibility: a real <label> on the file input, the status is announced
// through an aria-live region, focus moves to the report when it's ready.

import { useEffect, useRef, useState } from "react";
import type { PdfReport as PdfReportData } from "@/lib/pdf/checkPdf";
import { PdfReport } from "./report/PdfReport";

const MAX_MB = 50; // the whole file is held in the browser's memory

export function PdfChecker() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PdfReportData | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (report) reportRef.current?.focus();
  }, [report]);

  async function check(file: File) {
    setError(null);
    setReport(null);
    if (file.size > MAX_MB * 1e6) {
      setError(`That file is ${(file.size / 1e6).toFixed(0)} MB. The limit is ${MAX_MB} MB.`);
      return;
    }
    setBusy(true);
    setStatus("Opening the PDF…");
    try {
      // Load pdf.js only when needed: it's large, and the page works without it.
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const { checkPdf } = await import("@/lib/pdf/checkPdf");

      const bytes = new Uint8Array(await file.arrayBuffer());
      const task = pdfjs.getDocument({ data: bytes });
      let doc;
      try {
        doc = await task.promise;
      } catch (e) {
        const name = (e as { name?: string }).name;
        throw new Error(
          name === "PasswordException"
            ? "This PDF needs a password to open, so it can’t be checked. Screen reader users can’t open it either without the password."
            : "That file couldn’t be read as a PDF. It may be damaged, or not a PDF.",
        );
      }
      const r = await checkPdf(doc, {
        name: file.name,
        size: file.size,
        onPage: (n, of) => {
          if (n === 1 || n % 10 === 0 || n === of) setStatus(`Checking page ${n} of ${of}…`);
        },
      });
      await task.destroy(); // free the memory
      setReport(r);
      setStatus("Check finished. The report is below.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong reading that file.");
      setStatus("");
      inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="scan-form" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="pdf">Choose a PDF</label>
          <p className="hint" id="pdf-hint">
            Up to {MAX_MB} MB. It’s checked in your browser and never uploaded.
          </p>
          <input
            ref={inputRef}
            id="pdf"
            type="file"
            accept="application/pdf,.pdf"
            aria-describedby={error ? "pdf-hint pdf-error" : "pdf-hint"}
            aria-invalid={error ? true : undefined}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && !busy) void check(f); // not "disabled" while busy: that would drop keyboard focus
            }}
          />
          {error && (
            <p id="pdf-error" className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <p className="hint" aria-live="polite">
          {status}
        </p>
      </form>

      {report && (
        <div ref={reportRef} tabIndex={-1} className="report-focus">
          <PdfReport report={report} />
        </div>
      )}
    </>
  );
}
