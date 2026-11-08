"use client";

// When a scan finishes, the page swaps the progress box for the report.
// Without help, keyboard and screen-reader users would be left with focus on
// nothing. If we just came from the progress screen, move focus to the
// report's heading so it's announced. (On a fresh visit we don't steal focus.)

import { useEffect } from "react";

export function FocusReport({ id }: { id: string }) {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("focus-report") !== id) return;
      sessionStorage.removeItem("focus-report");
    } catch {
      return;
    }
    const h1 = document.querySelector<HTMLElement>(".report h1");
    if (h1) {
      h1.tabIndex = -1;
      h1.focus();
    }
  }, [id]);
  return null;
}
