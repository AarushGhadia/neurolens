import { describe, expect, it } from 'vitest'
import { addRicianNoise, applyInu, gaussianBlurZ, medianWhere } from './approximate'
import { parseNifti, writeNifti } from './nifti'

const shape: [number, number, number] = [6, 5, 8]
const n = shape[0] * shape[1] * shape[2]
const ramp = () => Float32Array.from({ length: n }, (_, i) => (i % 97) + 1)

describe('addRicianNoise', () => {
  it('gives identical output for the same seed, and different output for another', () => {
    const x = ramp()
    expect(addRicianNoise(x, 5, 42)).toEqual(addRicianNoise(x, 5, 42))
    expect(addRicianNoise(x, 5, 42)).not.toEqual(addRicianNoise(x, 5, 43))
  })
  it('with sigma 0 returns the input unchanged', () => {
    const x = ramp()
    expect(addRicianNoise(x, 0, 7)).toEqual(x)
  })
  it('is a magnitude, so never negative, and biased upward on zero signal', () => {
    const out = addRicianNoise(new Float32Array(20000), 10, 1)
    expect(Math.min(...out)).toBeGreaterThanOrEqual(0)
    const mean = out.reduce((a, b) => a + b, 0) / out.length
    expect(mean).toBeGreaterThan(10) // Rayleigh mean is sigma·sqrt(pi/2) ≈ 12.5
    expect(mean).toBeLessThan(15)
  })
  it('does not modify its input', () => {
    const x = ramp(), copy = x.slice()
    addRicianNoise(x, 5, 1)
    expect(x).toEqual(copy)
  })
})

describe('applyInu', () => {
  it('at 0% leaves a uniform image unchanged', () => {
    const ones = new Float32Array(n).fill(1)
    expect(applyInu(ones, shape, 0)).toEqual(ones)
  })
  it('at 20% stays at 1 on the x and y edges and rises to at most 1.2', () => {
    const out = applyInu(new Float32Array(n).fill(1), shape, 20)
    expect(out[0]).toBeCloseTo(1, 6)
    expect(Math.max(...out)).toBeLessThanOrEqual(1.2 + 1e-6)
    expect(Math.max(...out)).toBeGreaterThan(1.1)
  })
})

describe('gaussianBlurZ', () => {
  it('preserves the sum within 1e-3 relative', () => {
    const x = ramp()
    const sum = (a: Float32Array) => a.reduce((s, v) => s + v, 0)
    const out = gaussianBlurZ(x, shape, 5, [1, 1, 1])
    expect(Math.abs(sum(out) - sum(x)) / sum(x)).toBeLessThan(1e-3)
  })
  it('spreads an impulse along z only', () => {
    const x = new Float32Array(n)
    const at = (i: number, j: number, k: number) => i + shape[0] * (j + shape[1] * k)
    x[at(2, 2, 4)] = 1
    const out = gaussianBlurZ(x, shape, 3, [1, 1, 1])
    expect(out[at(2, 2, 3)]).toBeGreaterThan(0)
    expect(out[at(2, 2, 5)]).toBeCloseTo(out[at(2, 2, 3)], 6)
    expect(out[at(3, 2, 4)]).toBe(0)
    expect(out[at(2, 3, 4)]).toBe(0)
  })
})

describe('medianWhere', () => {
  it('takes the median of values whose mask is at least the threshold', () => {
    const v = Float32Array.of(1, 2, 3, 4, 100)
    const m = Float32Array.of(1, 1, 0.95, 0.2, 1)
    expect(medianWhere(v, m, 0.9)).toBe(2.5)
  })
})

describe('NIfTI', () => {
  it('round-trips geometry and data, and applies the scale slope on read', () => {
    const hdr = new ArrayBuffer(352)
    const dv = new DataView(hdr)
    dv.setInt32(0, 348, true)
    ;[3, ...shape, 1, 1, 1, 1].forEach((d, i) => dv.setInt16(40 + 2 * i, d, true))
    dv.setInt16(70, 2, true); dv.setInt16(72, 8, true) // uint8
    ;[1, 1, 1, 3, 1, 1, 1, 1].forEach((p, i) => dv.setFloat32(76 + 4 * i, p, true))
    dv.setFloat32(108, 352, true); dv.setFloat32(112, 2, true); dv.setFloat32(116, 10, true)
    dv.setInt16(254, 1, true)
    ;[[1, 0, 0, -90], [0, 1, 0, -126], [0, 0, 3, -72]].forEach((r, k) => r.forEach((v, i) => dv.setFloat32(280 + 16 * k + 4 * i, v, true)))
    new Uint8Array(hdr, 344, 4).set([0x6e, 0x2b, 0x31, 0])
    const file = new Uint8Array(352 + n)
    file.set(new Uint8Array(hdr))
    for (let i = 0; i < n; i++) file[352 + i] = i % 200
    const img = parseNifti(file.buffer)
    expect(img.shape).toEqual(shape)
    expect(img.spacing).toEqual([1, 1, 3])
    expect(img.data[5]).toBe(5 * 2 + 10)
    const again = parseNifti(writeNifti(img, img.data))
    expect(again.shape).toEqual(shape)
    expect(again.spacing).toEqual([1, 1, 3])
    expect(new DataView(again.header).getFloat32(280 + 16 * 2 + 12, true)).toBe(-72)
    expect(again.data).toEqual(img.data)
  })
})
