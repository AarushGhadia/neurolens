import { describe, expect, it } from 'vitest'
import { labelScheme, modelName } from './labels'

describe('labelScheme', () => {
  it('Standard Model: 10 labels, 0–9, with glial matter at 8', () => {
    const s = labelScheme('standard')
    expect(Object.keys(s).map(Number)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(s[8]).toBe('Glial matter')
  })
  it('subjects: 12 labels, 0–11, vessels at 8 and no glial matter', () => {
    const s = labelScheme('subject04')
    expect(Object.keys(s).map(Number)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(s[8]).toBe('Vessels')
    expect(Object.values(s)).not.toContain('Glial matter')
  })
  it('both schemes agree on CSF, gray and white matter', () => {
    for (const m of ['standard', 'subject18'])
      expect([labelScheme(m)[1], labelScheme(m)[2], labelScheme(m)[3]]).toEqual(['CSF', 'Gray matter', 'White matter'])
  })
})

describe('modelName', () => {
  it('names models for people', () => {
    expect(modelName('standard')).toBe('Standard Model')
    expect(modelName('subject04')).toBe('Subject 04')
  })
})
