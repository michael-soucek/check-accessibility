// Command line: npm run pdf -- path/to/file.pdf
// Prints a summary and writes a full HTML report to output/pdf/<file name>/.
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { checkPdf } from "./lib/pdf/checkPdf";
import { openPdf } from "./lib/pdf/openNode";
import { pdfReportHtml } from "./lib/reportHtml";

const file = process.argv[2];
if (!file || !file.toLowerCase().endsWith(".pdf")) {
  console.error("Usage: npm run pdf -- path/to/file.pdf");
  process.exit(1);
}

const bytes = new Uint8Array(await readFile(file));
const report = await checkPdf(await openPdf(bytes), { name: path.basename(file), size: (await stat(file)).size });

console.log(`\n${report.fileName}: ${report.pages} page${report.pages === 1 ? "" : "s"}, tagged: ${report.tagged ? "yes" : "no"}`);
console.log(report.verdict);
if (report.score.value !== null) console.log(`Automated score: ${report.score.value}/100`);
for (const c of report.checks.filter((c) => c.status === "fail" || c.status === "review")) {
  console.log(`\n[${c.status.toUpperCase()}] ${c.title}: ${c.result}`);
  for (const f of c.findings.slice(0, 5)) console.log(`   page ${f.page}: ${f.where}`);
  console.log(`   Fix: ${c.fix}`);
}

const outDir = path.join("output", "pdf", path.basename(file, path.extname(file)));
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
await writeFile(path.join(outDir, "report.html"), pdfReportHtml(report));
console.log(`\nFull report: ${path.resolve(outDir, "report.html")}`);
