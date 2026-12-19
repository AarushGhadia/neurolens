import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CSV_FIELDS, toCsv } from './csv'
import { metrics, type MetricRow } from './metrics'

describe('toCsv', () => {
  it('uses the SRS §7 field list as its header, exactly', () => {
    expect(CSV_FIELDS.join(',')).toBe(
      'asset_id,comparison_type,modality,thickness_mm,noise_pct,inu_pct,n_gm_voxels,n_wm_voxels,n_mask_voxels,cnr,nrmse,analysis_status')
    expect(toCsv(metrics).split('\n')[0]).toBe(CSV_FIELDS.join(','))
  })
  it('writes null as an empty cell, never 0', () => {
    const row = { ...metrics[0], cnr: null, nrmse: null, n_mask_voxels: null } as MetricRow
    const line = toCsv([row]).split('\n')[1]
    expect(line).toBe('t1_s01_n00_i00,self,T1,1,0,0,580517,495833,,,,ok')
  })
  it('reproduces results/metrics.csv byte for byte', () => {
    expect(toCsv(metrics)).toBe(readFileSync('results/metrics.csv', 'utf8'))
  })
})
