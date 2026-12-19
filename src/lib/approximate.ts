/**
 * Browser Approximations (FR-311): rough imitations of an Imaging Condition made from a Scan in the browser.
 * They are never BrainWeb simulations and their results never appear as findings.
 * Data layout is NIfTI voxel order: index = i + nx·(j + ny·k), shape = [nx, ny, nz].
 */
export type Shape = [number, number, number]

/** Seeded uniform RNG on [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Rician noise as MRI magnitude images have it: Gaussian noise with standard deviation `sigma` (intensity units)
 * on a real and an imaginary channel, then the magnitude. Callers express BrainWeb-style noise as
 * sigma = percent / 100 × the Baseline Scan's white-matter median.
 */
export function addRicianNoise(data: Float32Array, sigma: number, seed: number): Float32Array {
  if (sigma === 0) return data.slice()
  const rand = mulberry32(seed)
  const out = new Float32Array(data.length)
  for (let i = 0; i < data.length; i++) {
    // Box–Muller: two independent standard normals from two uniforms.
    const u1 = 1 - rand(), u2 = rand()
    const r = Math.sqrt(-2 * Math.log(u1)) * sigma
    const re = data[i] + r * Math.cos(2 * Math.PI * u2)
    const im = r * Math.sin(2 * Math.PI * u2)
    out[i] = Math.sqrt(re * re + im * im)
  }
  return out
}

/**
 * Blur along z only with a Gaussian of the given FWHM, as a rough stand-in for thicker slices (the grid stays 1 mm).
 * Each voxel's value is spread over its z-neighbours with weights renormalised inside the image, so the total is kept.
 */
export function gaussianBlurZ(data: Float32Array, shape: Shape, fwhmMm: number, spacingMm: Shape): Float32Array {
  const [nx, ny, nz] = shape
  const sigma = fwhmMm / (2 * Math.sqrt(2 * Math.log(2))) / spacingMm[2]
  if (!(sigma > 0)) return data.slice()
  const r = Math.max(1, Math.ceil(3 * sigma))
  const w = Array.from({ length: 2 * r + 1 }, (_, d) => Math.exp(-((d - r) ** 2) / (2 * sigma * sigma)))
  const out = new Float32Array(data.length)
  const plane = nx * ny
  for (let k = 0; k < nz; k++) {
    const lo = Math.max(-r, -k), hi = Math.min(r, nz - 1 - k)
    let norm = 0
    for (let d = lo; d <= hi; d++) norm += w[d + r]
    for (let d = lo; d <= hi; d++) {
      const f = w[d + r] / norm
      const src = k * plane, dst = (k + d) * plane
      for (let p = 0; p < plane; p++) out[dst + p] += data[src + p] * f
    }
  }
  return out
}

/** A smooth multiplicative field 1 + pct/100 · sin(π·x/X) · sin(π·y/Y): an approximation of INU, not BrainWeb's field. */
export function applyInu(data: Float32Array, shape: Shape, pct: number): Float32Array {
  const [nx, ny, nz] = shape
  if (pct === 0) return data.slice()
  const out = new Float32Array(data.length)
  const sx = Float64Array.from({ length: nx }, (_, i) => Math.sin((Math.PI * i) / Math.max(1, nx - 1)))
  const sy = Float64Array.from({ length: ny }, (_, j) => Math.sin((Math.PI * j) / Math.max(1, ny - 1)))
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const idx = i + nx * (j + ny * k)
        out[idx] = data[idx] * (1 + (pct / 100) * sx[i] * sy[j])
      }
  return out
}

/** Median of `values` where `mask` ≥ `threshold` (the R1 white-matter region when mask is the WM Fuzzy Tissue Map). */
export function medianWhere(values: Float32Array, mask: Float32Array, threshold: number): number {
  const picked: number[] = []
  for (let i = 0; i < values.length; i++) if (mask[i] >= threshold) picked.push(values[i])
  if (picked.length === 0) return NaN
  picked.sort((a, b) => a - b)
  const m = picked.length >> 1
  return picked.length % 2 ? picked[m] : (picked[m - 1] + picked[m]) / 2
}
