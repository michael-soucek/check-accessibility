"use client";

// The URL box. It runs in the browser: it sends the address to POST
// /api/scans and, if the server accepts it, moves to the results page.
//
// Accessibility details worth noticing:
//  - every input has a real <label>; the radio groups use <fieldset>/<legend>
//  - an error is linked to the input with aria-describedby and announced via
//    role="alert", and focus goes back to the input so it can be fixed
//  - the button uses aria-disabled while sending (a disabled button would
//    drop keyboard focus and is skipped by screen readers)

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LEVELS, VERSIONS, type Level, type Version } from "@/lib/levels";

export function ScanForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [version, setVersion] = useState<Version>("2.2");
  const [level, setLevel] = useState<Level>("AA");
  const [bestPractice, setBestPractice] = useState(false);
  const [scope, setScope] = useState<"page" | "site">("page");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch(scope === "site" ? "/api/sites" : "/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, version, level, bestPractice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      router.push(scope === "site" ? `/sites/${data.id}` : `/scans/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <form className="scan-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="url">Web page address</label>
        <p className="hint" id="url-hint">
          For example: example.com/contact. Public pages only; pages behind a login can’t be reached.
        </p>
        <div className="url-row">
          <input
            ref={inputRef}
            id="url"
            name="url"
            type="text"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "url-hint url-error" : "url-hint"}
          />
          <button type="submit" className="button" aria-disabled={sending}>
            {sending ? "Starting…" : "Check accessibility"}
          </button>
        </div>
        {error && (
          <p id="url-error" className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="options">
        <fieldset>
          <legend>What to check</legend>
          <div className="radio-row">
            <label>
              <input type="radio" name="scope" value="page" checked={scope === "page"} onChange={() => setScope("page")} />
              Just this page
            </label>
            <label>
              <input type="radio" name="scope" value="site" checked={scope === "site"} onChange={() => setScope("site")} />
              Up to 10 pages of the site
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>WCAG version</legend>
          <div className="radio-row">
            {VERSIONS.map((v) => (
              <label key={v}>
                <input
                  type="radio"
                  name="version"
                  value={v}
                  checked={version === v}
                  onChange={() => setVersion(v)}
                />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Conformance level</legend>
          <div className="radio-row">
            {LEVELS.map((l) => (
              <label key={l}>
                <input type="radio" name="level" value={l} checked={level === l} onChange={() => setLevel(l)} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <p className="hint">
        Level AA is what most laws and contracts require (the ADA rule, the European Accessibility Act). Each level
        includes the ones below it.
      </p>
      <div className="check">
        <label>
          <input type="checkbox" checked={bestPractice} onChange={(e) => setBestPractice(e.target.checked)} />
          Also show best-practice suggestions (not WCAG requirements)
        </label>
      </div>
    </form>
  );
}
