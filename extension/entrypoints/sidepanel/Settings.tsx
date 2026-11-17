// Which standard to test against. Most laws and contracts ask for WCAG 2.1 or
// 2.2 at Level AA, so that's the default.

import type { ScanOptions } from "@/lib/runScan";
import { LEVELS, VERSIONS, type Level, type Version } from "@/lib/levels";

export function Settings({ options, onChange }: { options: ScanOptions; onChange: (o: ScanOptions) => void }) {
  return (
    <details className="settings">
      <summary>
        Testing against <strong>WCAG {options.version} Level {options.level}</strong>
        {options.bestPractice && " + best practices"}
      </summary>
      <div className="settings-body">
        <label>
          WCAG version
          <select value={options.version} onChange={(e) => onChange({ ...options, version: e.target.value as Version })}>
            {VERSIONS.map((v) => (
              <option key={v} value={v}>
                WCAG {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Level
          <select value={options.level} onChange={(e) => onChange({ ...options, level: e.target.value as Level })}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                Level {l}
                {l === "AA" ? " (what most laws require)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={options.bestPractice}
            onChange={(e) => onChange({ ...options, bestPractice: e.target.checked })}
          />
          Also show best-practice suggestions (not WCAG requirements; never affect the result)
        </label>
      </div>
    </details>
  );
}
