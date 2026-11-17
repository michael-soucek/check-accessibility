// The side panel: check the current tab, show what's wrong, point at it on the page.

import { useCallback, useEffect, useRef, useState } from "react";
import type { ScanOptions, ScanReport } from "@/lib/runScan";
import { DEFAULT_OPTIONS, OPTIONS_KEY, REQUEST_KEY, resultKey, type ScanRequest, type StoredResult } from "../../lib/messages";
import { checkTab, CheckError } from "../../lib/scan";
import { Results } from "./Results";
import { Settings } from "./Settings";

type Status =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "error"; message: string; needsClick: boolean };

// A request left by the icon click counts only if it's fresh; an old one is
// from before the panel was last open.
const REQUEST_MAX_AGE = 15_000;

export function App() {
  const [tabId, setTabId] = useState<number | null>(null);
  const [stored, setStored] = useState<StoredResult | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [options, setOptions] = useState<ScanOptions>(DEFAULT_OPTIONS);
  const [announce, setAnnounce] = useState("");
  const [focusResults, setFocusResults] = useState(0);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const windowId = useRef<number | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  // ---- Which tab are we showing? The active tab of THIS window. -----------
  // If this panel was opened as an ordinary tab (it has an address of its
  // own), never treat that tab as the page to check.
  const ownTab = useRef<number | null>(null);
  useEffect(() => {
    void (async () => {
      ownTab.current = (await chrome.tabs.getCurrent())?.id ?? null;
      const w = await chrome.windows.getCurrent();
      windowId.current = w.id ?? null;
      const [tab] = await chrome.tabs.query({ active: true, windowId: w.id });
      if (tab?.id !== undefined && tab.id !== ownTab.current) setTabId(tab.id);
    })();

    const onActivated = (info: chrome.tabs.OnActivatedInfo) => {
      if (info.windowId === windowId.current && info.tabId !== ownTab.current) {
        setTabId(info.tabId);
        setStatus({ kind: "idle" });
      }
    };
    chrome.tabs.onActivated.addListener(onActivated);
    return () => chrome.tabs.onActivated.removeListener(onActivated);
  }, []);

  // ---- Settings, remembered between sessions ------------------------------
  useEffect(() => {
    void chrome.storage.local.get(OPTIONS_KEY).then((v) => v[OPTIONS_KEY] && setOptions({ ...DEFAULT_OPTIONS, ...v[OPTIONS_KEY] }));
  }, []);
  const changeOptions = (o: ScanOptions) => {
    setOptions(o);
    void chrome.storage.local.set({ [OPTIONS_KEY]: o });
  };

  // ---- The stored result for the tab we're showing ------------------------
  useEffect(() => {
    if (tabId === null) return;
    void chrome.storage.session.get(resultKey(tabId)).then((v) => setStored((v[resultKey(tabId)] as StoredResult) ?? null));
  }, [tabId]);

  // A reload or navigation makes the result out of date.
  useEffect(() => {
    if (tabId === null) return;
    const onUpdated = (id: number, change: chrome.tabs.OnUpdatedInfo) => {
      if (id !== tabId || change.status !== "loading") return;
      setStored((s) => {
        if (!s || s.stale) return s;
        const next = { ...s, stale: true };
        void chrome.storage.session.set({ [resultKey(id)]: next });
        return next;
      });
    };
    chrome.tabs.onUpdated.addListener(onUpdated);
    return () => chrome.tabs.onUpdated.removeListener(onUpdated);
  }, [tabId]);

  // After a check, move keyboard and screen-reader focus to the results
  // (in an effect, so it happens once React has drawn them).
  useEffect(() => {
    if (focusResults > 0) resultsHeading.current?.focus();
  }, [focusResults]);

  // ---- Checking ------------------------------------------------------------
  const checking = useRef(false);
  const runCheck = useCallback(async (id: number) => {
    if (checking.current) return; // the icon pressed twice: one check is enough
    checking.current = true;
    setTabId(id);
    setStatus({ kind: "checking" });
    setAnnounce("Checking the page…");
    try {
      const report = await checkTab(id, optionsRef.current);
      const entry: StoredResult = { report, stale: false };
      setStored(entry);
      setStatus({ kind: "idle" });
      void chrome.storage.session.set({ [resultKey(id)]: entry }).catch(() => {
        // Too big to keep (a huge page): fine, it's still shown now.
      });
      const n = report.issues.filter((i) => !i.bestPractice).length;
      setAnnounce(
        `Check finished. ${n === 0 ? "No automated WCAG problems found" : `${n} kind${n === 1 ? "" : "s"} of problem found`}.` +
          (report.score.value !== null ? ` Score ${report.score.value} out of 100.` : ""),
      );
      setFocusResults((n) => n + 1);
    } catch (e) {
      const err = e instanceof CheckError ? e : new CheckError("failed", String(e));
      setStatus({ kind: "error", message: err.message, needsClick: err.kind === "needs-click" });
      setAnnounce(err.message);
    } finally {
      checking.current = false;
    }
  }, []);

  // Most pages take a second or two. A page with thousands of elements can
  // take much longer (axe's target-size rule compares every pair of
  // controls), so say so rather than look stuck.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (status.kind !== "checking") return setSlow(false);
    const t = setTimeout(() => {
      setSlow(true);
      setAnnounce("Still checking. This page is big, so it can take up to a minute.");
    }, 5000);
    return () => clearTimeout(t);
  }, [status.kind]);

  // The icon was clicked: check the tab it was clicked on. Each window has
  // its own panel, so only take requests from this window.
  useEffect(() => {
    let myWindow: number | null = null;
    const take = (req: ScanRequest | undefined) => {
      if (!req || myWindow === null || req.windowId !== myWindow || Date.now() - req.at > REQUEST_MAX_AGE) return;
      void chrome.storage.session.remove(REQUEST_KEY);
      void runCheck(req.tabId);
    };
    void chrome.windows.getCurrent().then(async (w) => {
      myWindow = w.id ?? null;
      const v = await chrome.storage.session.get(REQUEST_KEY);
      take(v[REQUEST_KEY] as ScanRequest | undefined);
    });
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "session" && changes[REQUEST_KEY]?.newValue) take(changes[REQUEST_KEY].newValue as ScanRequest);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, [runCheck]);

  const report: ScanReport | null = stored?.report ?? null;
  const optionsDiffer =
    report &&
    (report.target.version !== options.version ||
      report.target.level !== options.level ||
      report.target.bestPractice !== options.bestPractice);

  return (
    <div className="app">
      <header className="top">
        <p className="brand">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="var(--ink)" />
            <path d="M17 33.5 27.5 44 47 22" fill="none" stroke="var(--bg)" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Check Accessibility
        </p>
        <button
          type="button"
          className="primary"
          onClick={() => tabId !== null && runCheck(tabId)}
          disabled={status.kind === "checking" || tabId === null}
          aria-describedby="shortcut-hint"
        >
          {status.kind === "checking" ? "Checking…" : report ? "Check again" : "Check this page"}
        </button>
      </header>
      <p id="shortcut-hint" className="hint">
        Shortcut: <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd> on any page
      </p>

      <Settings options={options} onChange={changeOptions} />

      {/* Screen readers hear progress and results without moving focus. */}
      <p className="visually-hidden" role="status" aria-live="polite">
        {announce}
      </p>

      {status.kind === "checking" && (
        <div className="checking" aria-hidden="true">
          <span className="spinner" />
          <span>
            Running {options.bestPractice ? "WCAG and best-practice" : "WCAG"} rules on the page…
            {slow && <span className="small block">This page is big, so it can take up to a minute.</span>}
          </span>
        </div>
      )}

      {status.kind === "error" && (
        <div className={`notice ${status.needsClick ? "info" : "error"}`}>
          <p>{status.message}</p>
          {status.needsClick && (
            <p className="small">
              Why: we only ask for permission to read the tab you choose, at the moment you choose it. We never
              see your other tabs or browsing.
            </p>
          )}
        </div>
      )}

      {report ? (
        <>
          {stored?.stale && (
            <div className="notice info">
              <p>This page has reloaded or changed since it was checked. Check again for an up-to-date result.</p>
            </div>
          )}
          {optionsDiffer && !stored?.stale && (
            <div className="notice info">
              <p>Your settings changed. Check again to test against WCAG {options.version} Level {options.level}.</p>
            </div>
          )}
          <Results report={report} tabId={tabId!} stale={!!stored?.stale} headingRef={resultsHeading} onAnnounce={setAnnounce} />
        </>
      ) : (
        status.kind !== "checking" && <Empty />
      )}

      <footer className="foot">
        <p>
          Checked in your browser with axe-core. Nothing about the page is uploaded.{" "}
          <a href="https://checkaccessibility.org/privacy" target="_blank" rel="noreferrer">
            Privacy
          </a>{" "}
          ·{" "}
          <a href="https://checkaccessibility.org/methodology" target="_blank" rel="noreferrer">
            How it works
          </a>
        </p>
      </footer>
    </div>
  );
}

function Empty() {
  return (
    <section className="empty" aria-labelledby="empty-h">
      <h1 id="empty-h">Check the page you’re on</h1>
      <ol>
        <li>Open any page, including ones you’ve logged in to.</li>
        <li>
          Click <strong>Check this page</strong>, the Check Accessibility icon in the toolbar, or press{" "}
          <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>.
        </li>
        <li>
          Go through the problems. <strong>Show on page</strong> scrolls to each one and outlines it.
        </li>
      </ol>
      <p className="small">
        Automated checks find many problems, but not all of them. Use the{" "}
        <a href="https://checkaccessibility.org/" target="_blank" rel="noreferrer">
          manual checklist on checkaccessibility.org
        </a>{" "}
        for the rest.
      </p>
    </section>
  );
}
