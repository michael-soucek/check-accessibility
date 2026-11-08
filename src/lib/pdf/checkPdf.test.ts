import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkPdf, type PdfReport } from "./checkPdf";
import { openPdf } from "./openNode";

// Test PDFs are made by test/fixtures/make-pdfs.mjs (see the list there).
async function check(name: string): Promise<PdfReport> {
  const bytes = new Uint8Array(readFileSync(`test/fixtures/${name}.pdf`));
  return checkPdf(await openPdf(bytes), { name: `${name}.pdf`, size: bytes.length });
}
const status = (r: PdfReport, id: string) => r.checks.find((c) => c.id === id)!.status;
const findings = (r: PdfReport, id: string) => r.checks.find((c) => c.id === id)!.findings;

describe("PDF checks", () => {
  it("passes a properly tagged PDF", async () => {
    const r = await check("good");
    expect(r.tagged).toBe(true);
    expect(r.title).toBe("Annual Report 2026");
    expect(r.lang).toBe("en");
    for (const id of ["tagged", "real-text", "title", "display-title", "language", "figure-alt", "table-headers", "headings"])
      expect(status(r, id), id).toBe("pass");
    expect(r.score.value).toBe(100);
    expect(r.verdict).toMatch(/not a certificate/);
  });

  it("fails an untagged PDF, and doesn't pretend to check what needs tags", async () => {
    const r = await check("untagged");
    expect(status(r, "tagged")).toBe("fail");
    expect(status(r, "figure-alt")).toBe("blocked");
    expect(status(r, "table-headers")).toBe("blocked");
    expect(status(r, "real-text")).toBe("pass");
  });

  it("finds each problem in a half-fixed PDF, and says where", async () => {
    const r = await check("partial");
    expect(status(r, "title")).toBe("fail");
    expect(status(r, "display-title")).toBe("fail");
    expect(status(r, "figure-alt")).toBe("fail");
    expect(findings(r, "figure-alt")[0]).toEqual({ page: 1, where: "Image 1 on the page, after the heading “Sales”" });
    expect(status(r, "table-headers")).toBe("fail");
    expect(findings(r, "table-headers")[0].where).toBe("Table “Sales by year”, after the heading “Sales”");
    expect(status(r, "headings")).toBe("review"); // H1 then H3
  });

  it("flags only the form field without a tooltip", async () => {
    const r = await check("form");
    expect(status(r, "form-fields")).toBe("fail");
    expect(findings(r, "form-fields")).toEqual([{ page: 1, where: "Form field “Text2”" }]);
  });

  it("says 'review', not 'fail', when an XFA layer might hold the names", async () => {
    const r = await check("form-xfa");
    expect(status(r, "form-fields")).toBe("review");
    expect(r.checks.find((c) => c.id === "form-fields")!.result).toMatch(/XFA/);
  });

  it("spots a scan with no real text", async () => {
    const r = await check("scanned");
    expect(status(r, "real-text")).toBe("fail");
  });

  it("scores only WCAG checks that passed or failed", async () => {
    const r = await check("untagged");
    // Counted: tagged (critical 10, fails), real-text (critical 10), title (serious 7),
    // display-title (moderate 3), language (serious 7, fails). Blocked checks don't count.
    // Total 37, lost 17.
    expect(r.score.rulesCounted).toBe(5);
    expect(r.score.rulesFailed).toBe(2);
    expect(r.score.value).toBe(Math.floor((100 * (37 - 17)) / 37)); // 54
  });
});
