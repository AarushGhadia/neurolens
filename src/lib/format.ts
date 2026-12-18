/** Number formatting for figures: a true minus sign, fixed decimals, a dash for missing values. */
export function fmtNum(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—'
  const s = Math.abs(v).toFixed(digits)
  return v < 0 && Number(s) !== 0 ? `\u2212${s}` : s
}

export const fmtTriple = (t: readonly number[], digits: number) => t.map((v) => v.toFixed(digits)).join(' × ')
export const fmtMB = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`
