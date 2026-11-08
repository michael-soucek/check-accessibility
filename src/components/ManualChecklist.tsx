"use client";

// Step 8: the manual checklist under a scan report.
//
// The machine can only test part of WCAG. For every criterion it didn't
// already fail, this shows how to check it yourself and lets you mark it
// Passes / Fails / Doesn't apply, with a note. The result at the top
// combines both: one failure anywhere means "does not conform"; only a
// fully checked list with no failures means "conforms" (by your judgment).
//
// Answers are saved in this browser (localStorage), per scan, until
// accounts arrive (step 7). Nothing is sent to the server.
//
// Accessibility: each criterion is a <fieldset> whose <legend> holds a real
// heading, so screen-reader users can jump between criteria by heading and
// hear the criterion name on every radio button.

import { useEffect, useMemo, useState } from "react";
import type { CriterionResult } from "@/lib/conformance";
import { STATUS_LABEL } from "@/lib/conformance";
import type { Level } from "@/lib/levels";
import { MANUAL_TESTS } from "@/data/manualTests";
import { cleanAnswers, combine, needsPerson, RESULT_LABEL, toCsv, type Answers, type ManualResult } from "@/lib/manualReview";

type Props = { id: string; url: string; version: string; level: Level; criteria: CriterionResult[] };

const CHOICES: (ManualResult | "unchecked")[] = ["unchecked", "pass", "fail", "na"];

export function ManualChecklist({ id, url, version, level, criteria }: Props) {
  const key = `a11y-checklist:${id}`;
  const [answers, setAnswers] = useState<Answers>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const list = useMemo(() => needsPerson(criteria), [criteria]);
  const review = combine(criteria, answers, version, level);

  // Load saved answers after the first render (the server can't see them).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setAnswers(cleanAnswers(JSON.parse(raw), new Set(criteria.map((c) => c.num))));
    } catch {
      /* private mode or blocked storage: the checklist still works, it just won't be remembered */
    }
  }, [key, criteria]);

  function save(next: Answers) {
    setAnswers(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* see above */
    }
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
        Your answers are saved in this browser only, for this scan. They aren’t sent anywhere. Tools you may need: a
        keyboard, browser zoom, and a free screen reader (VoiceOver on Mac and iPhone, NVDA on Windows,
        TalkBack on Android).
      </p>

      <div className={`checklist-result st-${review.state}`}>
        <p className="label">Result with your checks</p>
        <p>{review.text}</p>
        <p className="muted small">
          {review.checked} of {review.total} checked
          {review.manualFails > 0 && `, ${review.manualFails} marked as failing`}.
        </p>
        <progress max={review.total} value={review.checked} aria-label="Criteria checked" />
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
