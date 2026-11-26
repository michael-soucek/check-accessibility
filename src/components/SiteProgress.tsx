"use client";

// Shown while a site scan runs. Polls GET /api/sites/:id and refreshes the
// page when it's done. Same accessibility pattern as ScanProgress: the
// progress line is a role="status" live region.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type State = {
  status: "running" | "done" | "error";
  error: string | null;
  pagesTotal: number | null;
  pagesFinished: number;
  current: string | null;
};

export function SiteProgress({ id, url }: { id: string; url: string }) {
  const router = useRouter();
  const [s, setS] = useState<State>({ status: "running", error: null, pagesTotal: null, pagesFinished: 0, current: null });

  useEffect(() => {
    let stop = false;
    async function poll() {
      try {
        const res = await fetch(`/api/sites/${id}`, { cache: "no-store" });
        const data = await res.json();
        if (stop) return;
        if (!res.ok) {
          setS((x) => ({ ...x, status: "error", error: data.error ?? "Site scan not found." }));
          return;
        }
        setS(data);
        if (data.status === "done") {
          try {
            sessionStorage.setItem("focus-report", id);
          } catch {}
          router.refresh();
          return;
        }
        if (data.status === "running") setTimeout(poll, 2500);
      } catch {
        if (!stop) setTimeout(poll, 4000);
      }
    }
    poll();
    return () => {
      stop = true;
    };
  }, [id, router]);

  if (s.status === "error") {
    return (
      <div className="progress-screen">
        <div className="scan-error" role="alert">
          <h1>We couldn’t scan this site</h1>
          <p className="scanning-url">{url}</p>
          <p>{s.error}</p>
          <p>
            <Link href="/">Try another address</Link>
          </p>
        </div>
      </div>
    );
  }

  const message =
    s.status === "done"
      ? "Finished. Loading your report."
      : s.pagesTotal === null
        ? "Scanning the start page and looking for other pages to check…"
        : `${s.pagesFinished} of ${s.pagesTotal} pages checked…`;

  return (
    <div className="progress-screen">
      <div className="progress-box">
        <h1>Checking the site</h1>
        <p className="scanning-url">{url}</p>
        {s.pagesTotal === null ? (
          <div className="bar" aria-hidden="true">
            <span />
          </div>
        ) : (
          <progress className="site-progress" max={s.pagesTotal} value={s.pagesFinished} aria-label="Pages checked" />
        )}
        <p role="status">{message}</p>
        {/* Always there (a blank line until the first page starts), so the text below doesn't move. */}
        <p className="hint scanning-url">{s.current ? `Now checking: ${s.current}` : "\u00a0"}</p>
        <p className="hint">
          A site scan checks up to 10 pages, one at a time, so it usually takes 2 to 5 minutes. You can leave this page
          open, or bookmark it and come back.
        </p>
      </div>
    </div>
  );
}
