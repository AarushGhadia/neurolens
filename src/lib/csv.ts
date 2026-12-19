import type { MetricRow } from './metrics'

/** SRS §7 field list, in order (matches pipeline/analyze.py CSV_FIELDS). */
export const CSV_FIELDS = ['asset_id', 'comparison_type', 'modality', 'thickness_mm', 'noise_pct', 'inu_pct',
  'n_gm_voxels', 'n_wm_voxels', 'n_mask_voxels', 'cnr', 'nrmse', 'analysis_status'] as const

const FLOAT_FIELDS = new Set(['cnr', 'nrmse'])

/** Python writes floats with a decimal point (0.0), JavaScript would write 0: match the pipeline's file. */
function cell(field: string, v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') return FLOAT_FIELDS.has(field) && Number.isInteger(v) ? `${v}.0` : String(v)
  return String(v)
}

/** The metrics as CSV, byte-identical to results/metrics.csv: blank for null, never 0. */
export function toCsv(rows: MetricRow[]): string {
  const lines = [CSV_FIELDS.join(',')]
  for (const r of rows) lines.push(CSV_FIELDS.map((f) => cell(f, r[f])).join(','))
  return lines.join('\n') + '\n'
}
