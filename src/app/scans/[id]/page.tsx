// /scans/:id  - the results page.
// Server component: if the report is finished, render it right here (so the
// link can be shared and works without JavaScript). Otherwise show the
// progress screen, which polls and then refreshes this page.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Report } from "@/components/report/Report";
import { ScanProgress } from "@/components/ScanProgress";
import { FocusReport } from "@/components/FocusReport";
import { ManualChecklist } from "@/components/ManualChecklist";
import { getJob, readReport } from "@/server/jobs";
import { currentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scan results",
  robots: { index: false }, // people's scan results shouldn't appear in search engines
};

export default async function ScanPage({ params }: PageProps<"/scans/[id]">) {
  const { id } = await params;
  const report = await readReport(id);
  if (report) {
    return (
      <>
        <Report report={report} imageBase={`/api/scans/${id}/`} />
        <ManualChecklist
          id={id}
          url={report.finalUrl}
          version={report.target.version}
          level={report.target.level}
          criteria={report.criteria}
          signedIn={!!(await currentUser())}
        />
        <FocusReport id={id} />
      </>
    );
  }
  const job = getJob(id);
  if (!job) notFound();
  return <ScanProgress id={id} url={job.url} />;
}
