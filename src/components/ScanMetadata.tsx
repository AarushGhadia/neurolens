import { fmtMB, fmtTriple } from '../lib/format'
import { modelName } from '../lib/labels'
import type { WebAsset } from '../lib/manifest'

const MODALITY: Record<string, string> = { T1: 'T1-weighted', T2: 'T2-weighted', PD: 'Proton density' }

/** FR-105: the active Scan's settings and geometry, read from the manifest written from the file itself. */
export function ScanMetadata({ asset }: { asset: WebAsset }) {
  const rows: [string, string, boolean][] = [
    ['Modality', MODALITY[asset.modality ?? ''] ?? asset.modality ?? '—', false],
    ['Anatomical Model', asset.model === 'standard' ? 'Standard Model (normal adult brain)' : `${modelName(asset.model)} (20 normal models)`, false],
    ['Grid (voxels)', fmtTriple(asset.shape, 0), true],
    ['Voxel spacing', `${fmtTriple(asset.spacingMm, 2)} mm`, true],
    ['Noise', asset.noisePct === null ? '—' : `${asset.noisePct}%`, true],
    ['Intensity non-uniformity', asset.inuPct === null ? '—' : `${asset.inuPct}%`, true],
    ['Download', fmtMB(asset.bytes), true],
  ]
  return (
    <section className="panel" aria-label="Scan details">
      <h2 className="panel-title">Scan details</h2>
      <dl className="facts">
        {rows.map(([k, v, figure]) => (
          <div key={k}><dt>{k}</dt><dd className={figure ? 'fig' : undefined}>{v}</dd></div>
        ))}
      </dl>
    </section>
  )
}
