/** Series and hypothesis outcomes computed from results/metrics.json; no number is typed into the copy. */
import type { MetricRow } from './metrics'

export type Series = 'noise' | 'thickness' | 'inu'

/** One experiment's rows, starting from the Baseline's self row. */
export function series(rows: MetricRow[], kind: Series): MetricRow[] {
  const self = rows.filter((r) => r.comparison_type === 'self')
  const key = { noise: (r: MetricRow) => r.noise_pct, thickness: (r: MetricRow) => r.thickness_mm, inu: (r: MetricRow) => r.inu_pct }[kind]
  return [...self, ...rows.filter((r) => r.comparison_type === kind)].sort((a, b) => key(a) - key(b))
}

/** Volume of tissue classed as pure (fraction ≥ 0.9), in mL: voxels × 1 × 1 × thickness mm³ / 1000. */
export function pureVolumeMl(r: MetricRow, tissue: 'gm' | 'wm'): number | null {
  const n = tissue === 'gm' ? r.n_gm_voxels : r.n_wm_voxels
  return n === null ? null : (n * r.thickness_mm) / 1000
}

const falling = (v: (number | null)[]) => v.every((x) => x !== null) && v.every((x, i) => i === 0 || x! < v[i - 1]!)
const rising = (v: (number | null)[]) => v.every((x) => x !== null) && v.every((x, i) => i === 0 || x! > v[i - 1]!)

/** The verb for a change from `from` to `to`, so the copy can never say "fell" about a value that rose. */
export function change(from: number, to: number, [down, up, same]: [string, string, string] = ['fell', 'rose', 'did not change']): string {
  return to < from ? down : to > from ? up : same
}

/** How a series moved between its ends: only claims "every step" when every step moved the same way. */
export function everyStep(v: (number | null)[]): string {
  if (!v.every((x) => x !== null)) return 'though not every step was measured'
  if (falling(v)) return 'and it fell again at every step in between'
  if (rising(v)) return 'and it rose again at every step in between'
  return 'though not at every step in between'
}

export interface Outcome { supported: boolean | null }

/** Pre-registered H1–H3, judged only by direction (no significance test; docs/preregistration.md). */
export function hypothesisOutcomes(rows: MetricRow[]): Record<'H1' | 'H2' | 'H3', Outcome> {
  const noise = series(rows, 'noise')
  const thick = series(rows, 'thickness')
  const inu = series(rows, 'inu')
  const decide = (ok: boolean, complete: boolean): boolean | null => (complete ? ok : null)

  const cnrN = noise.map((r) => r.cnr), errN = noise.map((r) => r.nrmse)
  const h1 = decide(falling(cnrN) && rising(errN), noise.length > 1 && cnrN.every((v) => v !== null) && errN.every((v) => v !== null))

  const pureN = thick.map((r) => (r.n_gm_voxels === null || r.n_wm_voxels === null ? null : r.n_gm_voxels + r.n_wm_voxels))
  const pureV = thick.map((r) => { const g = pureVolumeMl(r, 'gm'), w = pureVolumeMl(r, 'wm'); return g === null || w === null ? null : g + w })
  const h2 = decide(falling(pureN) && falling(pureV), thick.length > 1 && pureN.every((v) => v !== null))

  const base = inu.find((r) => r.inu_pct === 0)?.cnr ?? null
  const with20 = inu.find((r) => r.inu_pct === 20)?.cnr ?? null
  const h3 = decide(base !== null && with20 !== null && with20 < base, base !== null && with20 !== null)

  return { H1: { supported: h1 }, H2: { supported: h2 }, H3: { supported: h3 } }
}
