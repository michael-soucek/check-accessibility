"use client";

// Step 8: the manual checklist under a scan report.
//
// The machine can only test part of WCAG. For every criterion it didn't
// already fail, this shows how to check it yourself and lets you mark it
// Passes / Fails / Doesn't apply, with a note. The result at the top
// combines both: one failure anywhere means "does not conform"; only a
// fully checked list with no failures means "conforms" (by your judgment).
//
// Where answers are saved:
//  - not signed in: in this browser only (localStorage), per scan
//  - signed in (step 7b): in your account, so they follow you to other
//    computers. Answers already in this browser are moved into the account
//    the first time you open the scan signed in.
//
// Accessibility: each criterion is a <fieldset> whose <legend> holds a real
// heading, so screen-reader users can jump between criteria by heading and
// hear the criterion name on every radio button.

import { useEffect, useMemo, useRef, useState } from "react";
import type { CriterionResult } from "@/lib/conformance";
import { STATUS_LABEL } from "@/lib/conformance";
import type { Level } from "@/lib/levels";
import { MANUAL_TESTS } from "@/data/manualTests";
import { cleanAnswers, combine, needsPerson, RESULT_LABEL, toCsv, type Answers, type ManualResult } from "@/lib/manualReview";

type Props = { id: string; url: string; version: string; level: Level; criteria: CriterionResult[]; signedIn?: boolean };

const CHOICES: (ManualResult | "unchecked")[] = ["unchecked", "pass", "fail", "na"];

export function ManualChecklist({ id, url, version, level, criteria, signedIn = false }: Props) {
  const key = `a11y-checklist:${id}`;
  const [answers, setAnswers] = useState<Answers>({});
  const [saveState, setSaveState] = useState<"" | "saving" | "saved" | "failed">("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [confirmClear, setConfirmClear] = useState(false);
  const list = useMemo(() => needsPerson(criteria), [criteria]);
  const review = combine(criteria, answers, version, level);

  const nums = useMemo(() => new Set(criteria.map((c) => c.num)), [criteria]);
  const local = (): Answers => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? cleanAnswers(JSON.parse(raw), nums) : {};
    } catch {
      return {}; // private mode or blocked storage: the checklist still works, it just won't be remembered
    }
  };

  async function putToAccount(next: Answers): Promise<boolean> {
    try {
      const res = await fetch(`/api/checklist/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // Load saved answers after the first render (the server page doesn't include them).
  useEffect(() => {
    if (!signedIn) {
      setAnswers(local());
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/checklist/${id}`, { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (data.answers) setAnswers(cleanAnswers(data.answers, nums));
        else {
          // Nothing in the account yet: move this browser's answers in, if any.
          const fromBrowser = local();
          if (Object.keys(fromBrowser).length && (await putToAccount(fromBrowser))) {
            setAnswers(fromBrowser);
            try {
              localStorage.removeItem(key);
            } catch {}
          }
        }
      } catch {
        if (!cancelled) setSaveState("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nums, signedIn, id]);

  function save(next: Answers) {
    setAnswers(next);
    if (!signedIn) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      return;
    }
    // Typing a note changes the answers on every key press; wait for a pause before saving.
    setSaveState("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => setSaveState((await putToAccount(next)) ? "saved" : "failed"), 700);
  }

  function set(num: string, change: { result?: ManualResult | "unchecked"; note?: string }) {
    const cur = { ...answers[num] };
    if (change.result !== undefined) {
      if (change.result === "unchecked") delete cur.result;
      else cur.result = change.result;
    }
    if (change.note !== undefined) cur.note = change.note;
    const next = { ...answers };
    if (cur.result || cur.note) next[num] = cur;
    else delete next[num];
    save(next);
  }

  function download() {
    const csv = toCsv(criteria, answers, (c) => STATUS_LABEL[c.status as CriterionResult["status"]]);
    let host = "page";
    try {
      host = new URL(url).hostname;
    } catch {}
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `wcag-${version}-${level}-checklist-${host}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const principles = [...new Set(list.map((c) => c.principle))];

  return (
    <section className="report checklist" aria-labelledby="checklist-title">
      <h2 id="checklist-title">Check the rest yourself ({list.length})</h2>
      <p>
        The scan can’t judge these {list.length} criteria on its own. For each one, follow the steps, then mark
        what you found. Criteria the scan already failed aren’t listed: fix those first (see “Problems found”
        above).
      </p>
      <p className="hint">
        {signedIn ? (
          <>Your answers are saved to your account.</>
        ) : (
          <>
            Your answers are saved in this browser only, for this scan. <a href="/signin">Sign in</a> to keep them in
            your account.
          </>
        )}{" "}
        Tools you may need: a keyboard, browser zoom, and a free screen reader (VoiceOver on Mac and iPhone, NVDA on
        Windows, TalkBack on Android).
      </p>

      <div className={`checklist-result st-${review.state}`}>
        <p className="label">Result with your checks</p>
        <p>{review.text}</p>
        <p className="muted small">
          {review.checked} of {review.total} checked
          {review.manualFails > 0 && `, ${review.manualFails} marked as failing`}.
        </p>
        <progress max={review.total} value={review.checked} aria-label="Criteria checked" />
        {signedIn && (
          <p className="muted small" role="status">
            {saveState === "saving"
              ? "Saving…"
              : saveState === "saved"
                ? "Saved to your account."
                : saveState === "failed"
                  ? "Couldn’t save to your account. Check your connection; your answers are still on this page."
                  : ""}
          </p>
        )}
        <div className="checklist-actions">
          <button type="button" className="button secondary" onClick={download}>
            Download results (CSV)
          </button>
          {Object.keys(answers).length > 0 &&
            (confirmClear ? (
              <>
                <button
                  type="button"
                  className="button danger"
                  onClick={() => {
                    save({});
                    setConfirmClear(false);
                  }}
                >
                  Yes, clear all my answers
                </button>
                <button type="button" className="button secondary" onClick={() => setConfirmClear(false)}>
                  Keep them
                </button>
              </>
            ) : (
              <button type="button" className="button secondary" onClick={() => setConfirmClear(true)}>
                Clear my answers…
              </button>
            ))}
        </div>
      </div>

      {principles.map((p) => (
        <div key={p}>
          <h3>{p}</h3>
          {list
            .filter((c) => c.principle === p)
            .map((c) => {
              const t = MANUAL_TESTS[c.num];
              const a = answers[c.num] ?? {};
              const name = `sc-${c.num}`;
              return (
                <fieldset key={c.num} className={`check-item res-${a.result ?? "unchecked"}`}>
                  <legend>
                    <h4>
                      {c.num} {c.name} <span className="muted">(Level {c.level})</span>
                    </h4>
                  </legend>
                  <p className="muted small">
                    Automated: {STATUS_LABEL[c.status]}
                    {c.status === "review" && ". See “Needs a person to check” above for what it flagged"}.
                    {t?.onlyIf && <> Only applies if {t.onlyIf}.</>}
                  </p>
                  {t && (
                    <ol className="steps">
                      {t.steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                  )}
                  <p className="small">
                    <a href={c.understandingUrl}>
                      W3C: Understanding {c.num}
                      <span className="visually-hidden"> {c.name}</span>
                    </a>
                  </p>
                  <div className="radio-row" role="radiogroup" aria-label={`Your result for ${c.num}`}>
                    {CHOICES.map((choice) => (
                      <label key={choice}>
                        <input
                          type="radio"
                          name={name}
                          value={choice}
                          checked={(a.result ?? "unchecked") === choice}
                          onChange={() => set(c.num, { result: choice })}
                        />
                        {RESULT_LABEL[choice]}
                      </label>
                    ))}
                  </div>
                  <label className="note-label" htmlFor={`${name}-note`}>
                    Notes <span className="muted">(optional)</span>
                  </label>
                  <textarea
                    id={`${name}-note`}
                    rows={2}
                    maxLength={2000}
                    value={a.note ?? ""}
                    onChange={(e) => set(c.num, { note: e.target.value })}
                  />
                </fieldset>
              );
            })}
        </div>
      ))}
    </section>
  );
}
