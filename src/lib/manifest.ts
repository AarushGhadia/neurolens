/** The web manifest written by scripts/export_web.py (public/data/manifest.json). */

export type AssetKind = 'scan' | 'tissue_discrete' | 'tissue_fuzzy'
export type Condition = 'noise' | 'thickness' | 'inu'

export interface WebAsset {
  id: string
  kind: AssetKind
  model: string
  modality: string | null
  thicknessMm: number | null
  noisePct: number | null
  inuPct: number | null
  tissue: string | null
  url: string
  bytes: number
  shape: [number, number, number]
  spacingMm: [number, number, number]
  /** The 4×4 voxel-to-world matrix of the stored array (array axis order, not world order). */
  affine?: number[][]
  calMin: number | null
  calMax: number | null
}

export const BASELINE_ID = 't1_s01_n00_i00'

let pending: Promise<WebAsset[]> | null = null

/** The display manifest, fetched once and shared; a failed fetch is forgotten so "Try again" refetches. */
export function loadWebManifest(): Promise<WebAsset[]> {
  pending ??= fetch(`${import.meta.env.BASE_URL}data/manifest.json`).then((res) => {
    if (!res.ok) throw new Error(`Could not load the data manifest (HTTP ${res.status})`)
    return res.json() as Promise<WebAsset[]>
  }).catch((e) => { pending = null; throw e })
  return pending
}

/** Start downloading a Scan so the viewer finds it in the HTTP cache (or in flight) when it asks. */
const warmed = new Set<string>()
export function warmScan(a: WebAsset): void {
  const url = dataUrl(a)
  if (warmed.has(url)) return
  warmed.add(url)
  fetch(url).then((r) => r.arrayBuffer()).catch(() => warmed.delete(url))
}

export function dataUrl(a: WebAsset): string {
  return `${import.meta.env.BASE_URL}data/${a.url}`
}

/** The one Imaging Condition this Scan changes from the Baseline Scan, or null if none or several. */
export function changedCondition(a: WebAsset): Condition | null {
  const changed: Condition[] = []
  if ((a.noisePct ?? 0) !== 0) changed.push('noise')
  if ((a.thicknessMm ?? 1) !== 1) changed.push('thickness')
  if ((a.inuPct ?? 0) !== 0) changed.push('inu')
  return changed.length === 1 ? changed[0] : null
}

const ORDER: Record<Condition, number> = { noise: 0, thickness: 1, inu: 2 }

/** Comparison Scans: Standard Model T1 Scans that differ from the Baseline in exactly one Imaging Condition. */
export function comparisonScans(assets: WebAsset[]): WebAsset[] {
  const level = (a: WebAsset) => (a.noisePct ?? 0) + (a.thicknessMm ?? 1) + (a.inuPct ?? 0)
  return assets
    .filter((a) => a.kind === 'scan' && a.model === 'standard' && a.modality === 'T1' && a.id !== BASELINE_ID)
    .filter((a) => changedCondition(a) !== null)
    .sort((a, b) => ORDER[changedCondition(a)!] - ORDER[changedCondition(b)!] || level(a) - level(b))
}
