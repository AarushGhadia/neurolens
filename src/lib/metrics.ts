/** Results of the pre-registered analysis, bundled at build time (no fetch). */
import rows from '../../results/metrics.json'
import volumes from '../../results/tissue_volumes.json'

export interface MetricRow {
  asset_id: string
  comparison_type: 'self' | 'noise' | 'thickness' | 'inu'
  modality: string
  thickness_mm: number
  noise_pct: number
  inu_pct: number
  n_gm_voxels: number | null
  n_wm_voxels: number | null
  n_mask_voxels: number | null
  cnr: number | null
  nrmse: number | null
  analysis_status: string
}

export interface TissueVolume { ml: number; percent_of_sum: number | null }

export const metrics = rows as MetricRow[]
export const tissueVolumes = volumes as Record<'gm' | 'wm' | 'csf', TissueVolume>

export function metricFor(assetId: string): MetricRow | undefined {
  return metrics.find((r) => r.asset_id === assetId)
}

/** A figure for display: a dash when the value could not be computed, never 0. */
export function formatMetric(v: number | null | undefined, digits: number): string {
  return v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(digits)
}
