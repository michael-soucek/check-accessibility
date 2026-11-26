"use client";

// Shown while a scan is queued or running. Polls GET /api/scans/:id every
// 1.5 seconds. When the scan finishes it asks the server to re-render the
// page, which then shows the report instead of this component.
//
// Progress text is in a role="status" live region, so screen readers
// announce changes without the user having to look for them.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Status = { status: "queued" | "running" | "done" | "error"; progress: string; position: number; error: string | null };

export function ScanProgress({ id, url }: { id: string; url: string }) {
  const router = useRouter();
  const [state, setState] = useState<Status>({ status: "queued", progress: "Waiting to start", position: 0, error: null });

  useEffect(() => {
    let stop = false;
    async function poll() {
      try {
        const res = await fetch(`/api/scans/${id}`, { cache: "no-store" });
        const data = (await res.json()) as Status & { error?: string };
        if (stop) return;
        if (!res.ok) {
          setState({ status: "error", progress: "", position: 0, error: data.error ?? "Scan not found." });
          return;
        }
        setState(data);
        if (data.status === "done") {
          // Remember to move focus to the report once it renders.
          try {
            sessionStorage.setItem("focus-report", id);
          } catch {}
          router.refresh();
          return;
        }
        if (data.status !== "error") setTimeout(poll, 1500);
      } catch {
        if (!stop) setTimeout(poll, 3000); // network blip: try again a bit later
      }
    }
    poll();
    return () => {
      stop = true;
    };
  }, [id, router]);

  if (state.status === "error") {
    return (
      <div className="progress-screen">
        <div className="scan-error" role="alert">
          <h1>We couldn’t scan this page</h1>
          <p className="scanning-url">{url}</p>
          <p>{state.error}</p>
          <p>
            <Link href="/">Try another address</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="progress-screen">
      <div className="progress-box">
        <h1>Checking accessibility</h1>
        <p className="scanning-url">{url}</p>
        <div className="bar" aria-hidden="true">
          <span />
        </div>
        <p role="status">
          {state.status === "queued" && state.position > 1
            ? `Waiting in line: ${state.position - 1} scan${state.position === 2 ? "" : "s"} ahead of yours.`
            : state.status === "done"
              ? "Finished. Loading your report."
              : `${state.progress}…`}
        </p>
        <p className="hint">This usually takes 10 to 30 seconds. You can leave this page open.</p>
      </div>
    </div>
  );
}
