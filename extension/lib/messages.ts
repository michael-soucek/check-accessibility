// What the parts of the extension leave for each other in chrome.storage.
// session storage lives in memory and is cleared when the browser closes;
// local storage keeps the person's settings.

import type { ScanOptions, ScanReport } from "@/lib/runScan";

/** Left by the background worker when the icon is clicked: "please check this tab". */
export const REQUEST_KEY = "scanRequest";
// windowId: each browser window has its own side panel; only that window's panel takes the request.
export type ScanRequest = { tabId: number; windowId: number; at: number };

/** The last result for a tab. `stale` once the tab reloads or navigates. */
export const resultKey = (tabId: number) => `result:${tabId}`;
export type StoredResult = { report: ScanReport; stale: boolean };

export const OPTIONS_KEY = "options";
export const DEFAULT_OPTIONS: ScanOptions = { version: "2.2", level: "AA", bestPractice: false };
