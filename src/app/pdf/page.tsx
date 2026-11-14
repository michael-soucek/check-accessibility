import type { Metadata } from "next";
import { AppSchema } from "@/components/AppSchema";
import { PdfChecker } from "@/components/PdfChecker";
import { pageMeta } from "@/lib/meta";

export const metadata: Metadata = pageMeta({
  title: "Free PDF Accessibility Checker (Runs in Your Browser)",
  description:
    "Check a PDF for accessibility: tags, title, language, image alt text, table headers, form fields. Runs in your browser; the file is never uploaded.",
  path: "/pdf",
  absolute: true,
});

export default function PdfPage() {
  return (
    <>
      <AppSchema
        path="/pdf"
        name="PDF accessibility checker"
        description="Check a PDF for accessibility: tags, title, language, image alt text, table headers and form fields. Runs in your browser; the file is never uploaded."
      />
      <section className="hero" aria-labelledby="pdf-title">
        <h1 id="pdf-title">Check a PDF for accessibility</h1>
        <p>
          See whether a screen reader can read your PDF: tags, title, language, image descriptions, table headers and
          form fields, each linked to the WCAG rule and W3C’s instructions for fixing it. The file never leaves your
          computer.
        </p>
      </section>
      <PdfChecker />
    </>
  );
}
