import { describe, expect, it } from 'vitest'
import { hypothesisOutcomes, pureVolumeMl, series } from './findings'
import { metrics, type MetricRow } from './metrics'

const row = (o: Partial<MetricRow>): MetricRow => ({
  asset_id: 'x', comparison_type: 'noise', modality: 'T1', thickness_mm: 1, noise_pct: 0, inu_pct: 0,
  n_gm_voxels: 10, n_wm_voxels: 10, n_mask_voxels: 10, cnr: 1, nrmse: 0, analysis_status: 'ok', ...o,
})

describe('series', () => {
  it('orders the noise series from the self row upward', () => {
    expect(series(metrics, 'noise').map((r) => r.noise_pct)).toEqual([0, 1, 3, 5, 7, 9])
    expect(series(metrics, 'thickness').map((r) => r.thickness_mm)).toEqual([1, 3, 5, 9])
    expect(series(metrics, 'inu').map((r) => r.inu_pct)).toEqual([0, 20])
  })
})

describe('pureVolumeMl', () => {
  it('converts pure-voxel counts to millilitres using the slice thickness', () => {
    expect(pureVolumeMl(row({ thickness_mm: 3, n_gm_voxels: 1000 }), 'gm')).toBeCloseTo(3.0)
    expect(pureVolumeMl(row({ n_gm_voxels: null }), 'gm')).toBeNull()
  })
})

describe('hypothesisOutcomes', () => {
  it('judges the real results', () => {
    const o = hypothesisOutcomes(metrics)
    expect(o.H1.supported).toBe(true)
    expect(o.H2.supported).toBe(true)
    expect(o.H3.supported).toBe(true)
  })
  it('reports not supported when CNR rises with noise', () => {
    const fake = [row({ comparison_type: 'self', cnr: 5 }), row({ noise_pct: 3, cnr: 6, nrmse: 0.1 })]
    expect(hypothesisOutcomes(fake).H1.supported).toBe(false)
  })
  it('is undecided when a needed value is missing', () => {
    expect(hypothesisOutcomes([row({ comparison_type: 'self' })]).H3.supported).toBeNull()
  })
})
