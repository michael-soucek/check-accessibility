"use client";

// The colour contrast checker. All maths is src/lib/contrast.ts, the same
// code the scan report uses for its suggested colours.
//
// Accessibility: every field has a visible label; an invalid colour is
// announced and linked to its field; results are in a polite live region.
// Colour samples are boxes with no text in them, so a deliberately
// low-contrast pair can never make this page fail contrast itself.

import { useId, useState } from "react";
import { contrastRatio, parseHex, suggestForeground, toHex } from "@/lib/contrast";

const CHECKS = [
  { what: "Normal text", level: "AA", min: 4.5, sc: "1.4.3" },
  { what: "Large text", level: "AA", min: 3, sc: "1.4.3" },
  { what: "Normal text", level: "AAA", min: 7, sc: "1.4.6" },
  { what: "Large text", level: "AAA", min: 4.5, sc: "1.4.6" },
  { what: "Icons, form field borders and other UI parts", level: "AA", min: 3, sc: "1.4.11" },
] as const;

const SC_PATH: Record<string, string> = {
  "1.4.3": "/wcag/1-4-3-contrast-minimum",
  "1.4.6": "/wcag/1-4-6-contrast-enhanced",
  "1.4.11": "/wcag/1-4-11-non-text-contrast",
};

function normalize(text: string): string | null {
  try {
    return toHex(parseHex(text));
  } catch {
    return null;
  }
}

// WCAG thresholds are exact: 4.499:1 fails 4.5:1. So never round a ratio up.
const show = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);

function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const valid = normalize(value);
  return (
    <div className="field colour-field">
      <label htmlFor={`${id}-hex`}>{label}</label>
      <p className="hint" id={`${id}-hint`}>
        A hex code such as #1a1a1a or #fff.
      </p>
      <div className="colour-row">
        <input
          id={`${id}-hex`}
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={valid ? undefined : true}
          aria-describedby={`${id}-hint${valid ? "" : ` ${id}-err`}`}
        />
        <label className="picker">
          <span className="visually-hidden">{label}: colour picker</span>
          <input type="color" value={valid ?? "#000000"} onChange={(e) => onChange(e.target.value)} />
        </label>
      </div>
      {!valid && (
        <p className="form-error" id={`${id}-err`}>
          That isn’t a hex colour. Use 3 or 6 hex digits, like #333 or #1a1a1a.
        </p>
      )}
    </div>
  );
}

export function ContrastChecker({ initialFg = "#777777", initialBg = "#ffffff" }: { initialFg?: string; initialBg?: string }) {
  const [fg, setFg] = useState(initialFg);
  const [bg, setBg] = useState(initialBg);
  const fgHex = normalize(fg);
  const bgHex = normalize(bg);
  const ratio = fgHex && bgHex ? contrastRatio(parseHex(fgHex), parseHex(bgHex)) : null;

  const suggestions =
    fgHex && bgHex && ratio !== null
      ? ([4.5, 7] as const)
          .filter((t) => ratio < t)
          .map((t) => {
            const s = suggestForeground(fgHex, bgHex, t);
            return { target: t, colour: s, ratio: s ? contrastRatio(parseHex(s), parseHex(bgHex)) : null };
          })
      : [];

  return (
    <section className="tool" aria-labelledby="tool-title">
      <h2 id="tool-title">Check two colours</h2>
      <div className="colour-fields">
        <ColourField label="Text colour" value={fg} onChange={setFg} />
        <ColourField label="Background colour" value={bg} onChange={setBg} />
      </div>
      <p>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            setFg(bg);
            setBg(fg);
          }}
        >
          Swap colours
        </button>
      </p>

      <p className="visually-hidden" aria-live="polite">
        {ratio !== null
          ? `Contrast ${show(ratio)} to 1. Normal text: ${ratio >= 7 ? "passes AA and AAA" : ratio >= 4.5 ? "passes AA, fails AAA" : "fails AA"}.`
          : ""}
      </p>
      <div>
        {ratio !== null && fgHex && bgHex && (
          <>
            <p className="ratio">
              Contrast ratio: <strong>{show(ratio)}:1</strong>
            </p>
            <p className="sample" aria-hidden="true">
              <span className="sample-box" style={{ background: bgHex }}>
                <span className="sample-bar" style={{ background: fgHex }} />
              </span>
            </p>
            <div className="table-wrap report">
              <table>
                <caption>
                  <code>{fgHex}</code> on <code>{bgHex}</code> against WCAG
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Used for</th>
                    <th scope="col">Level</th>
                    <th scope="col">Needs</th>
                    <th scope="col">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {CHECKS.map((c) => {
                    const pass = ratio >= c.min;
                    return (
                      <tr key={c.what + c.level}>
                        <th scope="row">
                          {c.what} (<a href={SC_PATH[c.sc]}>{c.sc}</a>)
                        </th>
                        <td>{c.level}</td>
                        <td>{c.min}:1</td>
                        <td className={pass ? "pass" : "fail"}>{pass ? "Passes" : "Fails"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <h3>Suggested fix</h3>
            {suggestions.length === 0 ? (
              <p>Nothing to fix: this pair passes every level, even AAA for normal text.</p>
            ) : (
              <ul className="swatches">
                {suggestions.map((s) => (
                  <li key={s.target}>
                    {s.colour && s.ratio !== null ? (
                      <>
                        <span className="chip" style={{ background: s.colour }} aria-hidden="true" /> To reach{" "}
                        {s.target}:1 ({s.target === 4.5 ? "AA for normal text" : "AAA for normal text"}), change the text
                        to <code>{s.colour}</code> ({show(s.ratio)}:1).{" "}
                        <button type="button" className="linklike" onClick={() => setFg(s.colour!)}>
                          Use {s.colour}
                        </button>
                      </>
                    ) : (
                      <>
                        No text colour reaches {s.target}:1 on this background. Change the background colour instead.
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
