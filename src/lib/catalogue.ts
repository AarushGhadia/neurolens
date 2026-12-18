/** The planned Comparison Scans (SRS §5 inventory), whether or not this build has them (FR-307, AC-11). */
import { BASELINE_ID, changedCondition, type Condition, type WebAsset } from './manifest'

export function parseScanId(id: string): { thicknessMm: number; noisePct: number; inuPct: number } | null {
  const m = /^t1_s(\d\d)_n(\d\d)_i(\d\d)$/.exec(id)
  return m ? { thicknessMm: Number(m[1]), noisePct: Number(m[2]), inuPct: Number(m[3]) } : null
}

const PLANNED = [
  't1_s01_n01_i00', 't1_s01_n03_i00', 't1_s01_n05_i00', 't1_s01_n07_i00', 't1_s01_n09_i00',
  't1_s03_n00_i00', 't1_s05_n00_i00', 't1_s09_n00_i00', 't1_s01_n00_i20',
]

export interface CatalogueEntry {
  id: string
  condition: Condition | 'self'
  label: string       // full accessible name
  short: string       // the level alone, for the chip
  asset?: WebAsset    // undefined when this build does not include it
}

function describe(id: string): Pick<CatalogueEntry, 'condition' | 'label' | 'short'> {
  const p = parseScanId(id)!
  if (id === BASELINE_ID) return { condition: 'self', label: 'Baseline itself (self-check)', short: 'Itself' }
  if (p.noisePct) return { condition: 'noise', label: `Noise ${p.noisePct}%`, short: `${p.noisePct}%` }
  if (p.thicknessMm !== 1) return { condition: 'thickness', label: `Slice thickness ${p.thicknessMm} mm`, short: `${p.thicknessMm} mm` }
  return { condition: 'inu', label: `Intensity non-uniformity ${p.inuPct}%`, short: `${p.inuPct}%` }
}

export function comparisonCatalogue(assets: WebAsset[]): CatalogueEntry[] {
  return [...PLANNED, BASELINE_ID].map((id) => ({ id, ...describe(id), asset: assets.find((a) => a.id === id) }))
}

/** "T1 · 1 mm · noise 5% · INU 0%", with the condition that differs from the Baseline marked. */
export function settingsParts(a: WebAsset): { text: string; changed: boolean }[] {
  const c = changedCondition(a)
  return [
    { text: a.modality ?? '—', changed: false },
    { text: `${a.thicknessMm ?? '—'} mm`, changed: c === 'thickness' },
    { text: `noise ${a.noisePct ?? '—'}%`, changed: c === 'noise' },
    { text: `INU ${a.inuPct ?? '—'}%`, changed: c === 'inu' },
  ]
}
