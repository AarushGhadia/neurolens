import { describe, expect, it } from 'vitest'
import { comparisonCatalogue, parseScanId, settingsParts } from './catalogue'
import type { WebAsset } from './manifest'

const asset = (id: string): WebAsset => ({
  id, kind: 'scan', model: 'standard', modality: 'T1', ...parseScanId(id)!, tissue: null, url: `${id}.nii.gz`, bytes: 1,
  shape: [181, 217, 181], spacingMm: [1, 1, 1], calMin: 0, calMax: 1,
})

describe('parseScanId', () => {
  it('reads thickness, noise and INU from a Standard Model Scan id', () => {
    expect(parseScanId('t1_s03_n05_i20')).toEqual({ thicknessMm: 3, noisePct: 5, inuPct: 20 })
  })
  it('returns null for other ids', () => expect(parseScanId('tissue_gm')).toBeNull())
})

describe('comparisonCatalogue', () => {
  it('lists every planned Comparison Scan, marking the ones missing from the build', () => {
    const cat = comparisonCatalogue([asset('t1_s01_n00_i00'), asset('t1_s01_n05_i00'), asset('t1_s03_n00_i00')])
    expect(cat.map((e) => e.id)).toEqual([
      't1_s01_n01_i00', 't1_s01_n03_i00', 't1_s01_n05_i00', 't1_s01_n07_i00', 't1_s01_n09_i00',
      't1_s03_n00_i00', 't1_s05_n00_i00', 't1_s09_n00_i00', 't1_s01_n00_i20', 't1_s01_n00_i00',
    ])
    expect(cat.find((e) => e.id === 't1_s01_n05_i00')!.asset).toBeDefined()
    expect(cat.find((e) => e.id === 't1_s01_n07_i00')!.asset).toBeUndefined()
    expect(cat.find((e) => e.id === 't1_s01_n00_i00')!.condition).toBe('self')
    expect(cat.find((e) => e.id === 't1_s03_n00_i00')!.label).toBe('Slice thickness 3 mm')
  })
})

describe('settingsParts', () => {
  it('names each setting and marks the one that differs from the Baseline', () => {
    expect(settingsParts(asset('t1_s01_n05_i00'))).toEqual([
      { text: 'T1', changed: false }, { text: '1 mm', changed: false }, { text: 'noise 5%', changed: true }, { text: 'INU 0%', changed: false },
    ])
  })
})
