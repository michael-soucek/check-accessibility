// "Copy summary": the result as plain text, for an issue tracker or an email.

import type { ScanReport } from "@/lib/runScan";

export function summaryText(r: ScanReport): string {
  const lines = [
    `Accessibility check: ${r.pageTitle || r.finalUrl}`,
    r.finalUrl,
    `WCAG ${r.target.version} Level ${r.target.level}, ${new Date(r.scannedAt).toLocaleString()}`,
    r.verdict,
    r.score.value === null ? "Automated score: none (nothing to score)" : `Automated score: ${r.score.value}/100`,
    "",
  ];
  r.issues.forEach((iss, i) => {
    const sc = iss.criteria.map((c) => `${c.num} ${c.name} (${c.level})`).join("; ");
    lines.push(
      `${i + 1}. ${iss.title} [${iss.impact}${iss.bestPractice ? ", best practice" : ""}] - ${iss.instances.length} element${iss.instances.length === 1 ? "" : "s"}`,
    );
    if (sc) lines.push(`   WCAG: ${sc}`);
    if (iss.guide) lines.push(`   Fix: ${iss.guide.fix}`);
    for (const inst of iss.instances.slice(0, 3)) lines.push(`   - ${inst.selector}`);
    if (iss.instances.length > 3) lines.push(`   - and ${iss.instances.length - 3} more`);
  });
  if (!r.issues.length) lines.push("No automated problems found. Automated checks can't catch everything; test with a keyboard and a screen reader too.");
  lines.push("", "Checked with Check Accessibility (checkaccessibility.org)");
  return lines.join("\n");
}
