// /sites/:id  - the site scan results page. Like /scans/:id: the finished
// report is rendered on the server; while running, the progress screen polls.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteReport } from "@/components/report/SiteReport";
import { SiteProgress } from "@/components/SiteProgress";
import { FocusReport } from "@/components/FocusReport";
import { advance, getSite, summarizeSite } from "@/server/sites";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Site scan results",
  robots: { index: false },
};

export default async function SitePage({ params }: PageProps<"/sites/[id]">) {
  const { id } = await params;
  let site = await getSite(id, false);
  if (!site) notFound();
  if (site.status === "running") {
    await advance(id);
    site = (await getSite(id, false))!;
  }
  if (site.status !== "done") return <SiteProgress id={id} url={site.url} />;

  const full = (await getSite(id))!;
  const target = `WCAG ${full.options.version} Level ${full.options.level}`;
  return (
    <>
      <SiteReport
        startUrl={full.url}
        options={full.options}
        createdAt={full.createdAt}
        pages={full.pages}
        summary={summarizeSite(full.pages, target)}
      />
      <FocusReport id={id} />
    </>
  );
}
