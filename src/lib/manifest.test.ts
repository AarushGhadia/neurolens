import { describe, expect, it } from 'vitest'
import { BASELINE_ID, changedCondition, comparisonScans, type WebAsset } from './manifest'
import { formatMetric } from './metrics'

const scan = (id: string, o: Partial<WebAsset>): WebAsset => ({
  id, kind: 'scan', model: 'standard', modality: 'T1', thicknessMm: 1, noisePct: 0, inuPct: 0, tissue: null,
  url: `${id}.nii.gz`, bytes: 1, shape: [181, 217, 181], spacingMm: [1, 1, 1], calMin: 0, calMax: 1, ...o,
})

const assets: WebAsset[] = [
  scan(BASELINE_ID, {}),
  scan('t1_s01_n09_i00', { noisePct: 9 }),
  scan('t1_s01_n03_i00', { noisePct: 3 }),
  scan('t1_s03_n00_i00', { thicknessMm: 3 }),
  scan('t1_s01_n00_i20', { inuPct: 20 }),
  scan('t2_s01_n00_i00', { modality: 'T2' }),
  scan('pd_s01_n00_i00', { modality: 'PD' }),
  scan('subj04_t1', { model: 'subject04', noisePct: null, inuPct: null }),
  scan('t1_s01_n03_i20', { noisePct: 3, inuPct: 20 }),
]

describe('comparisonScans', () => {
  it('excludes T2, PD, the baseline, subject models and two-condition scans; sorts noise, thickness, INU', () => {
    expect(comparisonScans(assets).map((a) => a.id)).toEqual([
      't1_s01_n03_i00', 't1_s01_n09_i00', 't1_s03_n00_i00', 't1_s01_n00_i20',
    ])
  })
})

describe('changedCondition', () => {
  it('names the one Imaging Condition that differs', () => {
    expect(changedCondition(assets.find((a) => a.id === 't1_s03_n00_i00')!)).toBe('thickness')
    expect(changedCondition(assets.find((a) => a.id === 't1_s01_n09_i00')!)).toBe('noise')
    expect(changedCondition(assets.find((a) => a.id === 't1_s01_n00_i20')!)).toBe('inu')
  })
  it('is null when two conditions changed or none did', () => {
    expect(changedCondition(assets.find((a) => a.id === 't1_s01_n03_i20')!)).toBeNull()
    expect(changedCondition(assets[0])).toBeNull()
  })
})

describe('formatMetric', () => {
  it('shows a dash for missing values and keeps real zeros', () => {
    expect(formatMetric(null, 2)).toBe('—')
    expect(formatMetric(0, 2)).toBe('0.00')
    expect(formatMetric(12.1066, 1)).toBe('12.1')
  })
})

import { parseRoute } from './router'

describe('parseRoute', () => {
  it('reads hash routes and falls back to explore', () => {
    expect(parseRoute('#/quality')).toBe('quality')
    expect(parseRoute('#/findings?x=1')).toBe('findings')
    expect(parseRoute('')).toBe('explore')
    expect(parseRoute('#/nonsense')).toBe('explore')
  })
})
