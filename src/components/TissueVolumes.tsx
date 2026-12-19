import { tissueVolumes } from '../lib/metrics'

const ROWS = [
  { key: 'gm', name: 'Gray matter' },
  { key: 'wm', name: 'White matter' },
  { key: 'csf', name: 'Cerebrospinal fluid' },
] as const

/** FR-205: the Standard Model's tissue volumes from results/tissue_volumes.json, in mL and as a share of GM + WM + CSF. */
export function TissueVolumes() {
  return (
    <section className="panel" role="region" aria-labelledby="volumes-title">
      <h2 className="panel-title" id="volumes-title">Tissue volumes</h2>
      <div className="share-bar" aria-hidden="true">
        {ROWS.map((r) => <span key={r.key} className={`swatch-${r.key}`} style={{ flexGrow: tissueVolumes[r.key].percent_of_sum ?? 0 }} />)}
      </div>
      <dl className="facts volumes">
        {ROWS.map((r) => {
          const v = tissueVolumes[r.key]
          return (
            <div key={r.key}>
              <dt><span className={`swatch swatch-${r.key}`} aria-hidden="true" />{r.name}</dt>
              <dd><span className="fig" data-volume={r.key}>{v.ml.toFixed(1)} mL</span><span className="fig share" data-share={r.key}>{v.percent_of_sum === null ? '—' : `${v.percent_of_sum.toFixed(1)}%`}</span></dd>
            </div>
          )
        })}
      </dl>
      <p className="panel-note">Summed from BrainWeb's fuzzy tissue maps (each voxel's tissue fraction × 1 mm³). These describe the anatomical model, so weighting, noise and slice thickness never change them.</p>
    </section>
  )
}
