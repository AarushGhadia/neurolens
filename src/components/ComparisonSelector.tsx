import type { CatalogueEntry } from '../lib/catalogue'
import { dataUrl } from '../lib/manifest'

const GROUPS: { condition: CatalogueEntry['condition']; title: string }[] = [
  { condition: 'noise', title: 'Noise' },
  { condition: 'thickness', title: 'Slice thickness' },
  { condition: 'inu', title: 'Intensity non-uniformity' },
  { condition: 'self', title: 'Self-check' },
]

const warmed = new Set<string>()
/** Start downloading a Scan when the pointer or focus reaches its entry, so choosing it feels instant. */
function prefetch(e: CatalogueEntry) {
  if (!e.asset) return
  const url = dataUrl(e.asset)
  if (warmed.has(url)) return
  warmed.add(url)
  fetch(url).catch(() => warmed.delete(url))
}

/** FR-303–305, FR-307: only the Comparison Scans this build has can be chosen; the rest say "Not downloaded". */
export function ComparisonSelector({ entries, value, onSelect }: { entries: CatalogueEntry[]; value: string; onSelect: (id: string) => void }) {
  return (
    <fieldset className="selector">
      <legend className="panel-title">Comparison Scan</legend>
      {GROUPS.map((g) => (
        <div key={g.condition} className="selector-group" role="radiogroup" aria-label={g.title}>
          <span className="selector-title">{g.title}</span>
          <div className="chips">
            {entries.filter((e) => e.condition === g.condition).map((e) => (
              <label key={e.id} className="tab chip" data-option={e.id} data-missing={!e.asset || undefined}
                onPointerEnter={() => prefetch(e)} onFocus={() => prefetch(e)}>
                <input type="radio" name="comparison" value={e.id} checked={value === e.id} disabled={!e.asset}
                  aria-label={e.asset ? e.label : `${e.label} (not downloaded)`} onChange={() => onSelect(e.id)} />
                <span className="fig">{e.short}</span>
                {!e.asset && <small>Not downloaded</small>}
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  )
}
