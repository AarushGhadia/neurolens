import { useEffect, useMemo, useRef, useState } from 'react'
import { ApproximationPanel, type Approximation } from '../components/ApproximationPanel'
import { BarChart } from '../components/charts/BarChart'
import { ComparisonPair, type Layout, type PairHandle, type Which } from '../components/ComparisonPair'
import { ComparisonSelector } from '../components/ComparisonSelector'
import { MetricReadout } from '../components/MetricReadout'
import type { Axis, Plane, ViewerLocation } from '../components/MriViewer'
import { NoiseLadder } from '../components/NoiseLadder'
import { PageHeader } from '../components/Shell'
import { NoWebGL } from '../components/ViewerState'
import { ZoomControls } from '../components/ZoomControls'
import { comparisonCatalogue } from '../lib/catalogue'
import { fmtNum } from '../lib/format'
import { gridMismatch, worldExtent } from '../lib/geometry'
import { BASELINE_ID, dataUrl, loadWebManifest, type WebAsset } from '../lib/manifest'
import { formatMetric, metricFor, metrics } from '../lib/metrics'
import { usePhone } from '../lib/usePhone'
import { hasWebGL2 } from '../lib/webgl'

const DEFAULT_COMPARISON = 't1_s01_n09_i00'
const PLANES: { plane: Plane; name: string; axis: Axis; letter: string }[] = [
  { plane: 'axial', name: 'Axial', axis: 2, letter: 'z' },
  { plane: 'coronal', name: 'Coronal', axis: 1, letter: 'y' },
  { plane: 'sagittal', name: 'Sagittal', axis: 0, letter: 'x' },
]

const noiseRows = metrics.filter((r) => r.comparison_type === 'self' || r.comparison_type === 'noise').sort((a, b) => a.noise_pct - b.noise_pct)

export default function QualityPage() {
  const phone = usePhone()
  const webgl = useMemo(hasWebGL2, [])
  const [assets, setAssets] = useState<WebAsset[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [choice, setChoice] = useState(DEFAULT_COMPARISON)
  const [plane, setPlane] = useState<Plane>('axial')
  const [showing, setShowing] = useState<Which>('baseline')
  const [loc, setLoc] = useState<ViewerLocation | null>(null)
  const [layout, setLayout] = useState<Layout>('side')
  const [wipe, setWipe] = useState(50)
  const [approx, setApprox] = useState<Approximation | null>(null)
  // Each approximation is a blob: URL; free the old one when it is replaced or the page closes.
  useEffect(() => () => { if (approx) URL.revokeObjectURL(approx.url) }, [approx])
  const pair = useRef<PairHandle>(null)

  useEffect(() => {
    setError(null)
    loadWebManifest().then(setAssets, (e: Error) => setError(e.message))
  }, [attempt])

  const catalogue = useMemo(() => comparisonCatalogue(assets ?? []), [assets])
  const baseline = assets?.find((a) => a.id === BASELINE_ID)
  const comparison = catalogue.find((e) => e.id === choice)?.asset ?? catalogue.find((e) => e.asset)?.asset
  const extent = baseline?.affine ? worldExtent(baseline) : null
  const p = PLANES.find((x) => x.plane === plane)!
  // A wipe overlays the two Scans pixel for pixel, which is only honest when they share one grid.
  const canWipe = !phone && !!baseline && !!comparison && (approx !== null || gridMismatch(baseline, comparison) === null)
  const wmMap = assets?.find((a) => a.id === 'tissue_wm')
  const shownLayout: Layout = canWipe ? layout : 'side'

  const worst = metricFor('t1_s01_n09_i00')
  const base = metricFor(BASELINE_ID)
  const finding = worst?.cnr != null && base?.cnr != null
    ? `At 9% noise the gray–white contrast-to-noise ratio falls from ${formatMetric(base.cnr, 1)} to ${formatMetric(worst.cnr, 1)}, about a ${fmtNum((1 - worst.cnr / base.cnr) * 100, 0)}% drop.`
    : null

  // Bumped on every Scan choice and reset, so an approximation still being made then is dropped (Review Focus 1).
  const [choiceNo, setChoiceNo] = useState(0)
  const reset = () => {
    setChoiceNo((n) => n + 1)
    setChoice(DEFAULT_COMPARISON)
    setPlane('axial')
    setShowing('baseline')
    setLayout('side')
    setWipe(50)
    setApprox(null)
    pair.current?.resetZoom()
    if (extent) pair.current?.centre(extent.map(([lo, hi]) => (lo + hi) / 2) as [number, number, number])
  }
  const select = (id: string) => { setChoiceNo((n) => n + 1); setChoice(id); setApprox(null); if (phone) setShowing('comparison') }
  const selectedNoise = approx ? -1 : noiseRows.findIndex((r) => r.asset_id === comparison?.id)

  return (
    <>
      <PageHeader title="Quality Lab" actions={<button type="button" className="btn" onClick={reset}>Reset</button>} />
      {finding && <p className="finding">{finding}</p>}
      {error ? (
        <div className="inline-panel" role="alert">
          <p>The list of Scans could not load ({error}).</p>
          <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
        </div>
      ) : (
        <>
          <NoiseLadder selected={comparison?.id ?? ''} onSelect={(id) => select(id)} />
          <div className="lab">
            <div className="lab-side">
              <ComparisonSelector entries={catalogue} value={approx ? '' : comparison?.id ?? ''} onSelect={select} />
              {webgl && baseline && wmMap && (
                <ApproximationPanel scanUrl={dataUrl(baseline)} wmUrl={dataUrl(wmMap)} active={approx !== null} choice={choiceNo}
                  onShow={(a) => { setApprox(a); if (phone) setShowing('comparison') }} onClear={() => setApprox(null)} />
              )}
            </div>
            <div className="lab-main">
              <div className="viewer-bar">
                <div className="plane-tabs" role="radiogroup" aria-label="Plane">
                  {PLANES.map((x) => (
                    <label key={x.plane} className="tab">
                      <input type="radio" name="qplane" checked={plane === x.plane} onChange={() => setPlane(x.plane)} aria-label={x.name} />
                      <span>{x.name}</span>
                    </label>
                  ))}
                </div>
                {!phone && (
                  <div className="plane-tabs layout-tabs" role="radiogroup" aria-label="Layout">
                    {([['side', 'Side by side'], ['wipe', 'Wipe']] as [Layout, string][]).map(([l, name]) => (
                      <label key={l} className="tab" title={l === 'wipe' && !canWipe ? 'Wipe needs both Scans on the same grid' : undefined}>
                        <input type="radio" name="layout" checked={shownLayout === l} disabled={l === 'wipe' && !canWipe}
                          onChange={() => setLayout(l)} aria-label={name} />
                        <span>{name}</span>
                      </label>
                    ))}
                  </div>
                )}
                {phone && (
                  <div className="plane-tabs" role="radiogroup" aria-label="Showing">
                    {(['baseline', 'comparison'] as Which[]).map((w) => (
                      <label key={w} className="tab">
                        <input type="radio" name="showing" checked={showing === w} onChange={() => setShowing(w)} />
                        <span>{w === 'baseline' ? 'Baseline' : 'Comparison'}</span>
                      </label>
                    ))}
                  </div>
                )}
                {webgl && <ZoomControls target={pair} />}
                {extent && webgl && (
                  <label className="range bar-range">
                    <span>{p.name}</span>
                    <input type="range" aria-label={`${p.name} slice (${p.letter}, mm)`} min={extent[p.axis][0]} max={extent[p.axis][1]} step={1}
                      value={loc ? loc.mm[p.axis] : (extent[p.axis][0] + extent[p.axis][1]) / 2}
                      onChange={(e) => pair.current?.setMm(p.axis, Number(e.target.value))} />
                    <output className="fig">{fmtNum(loc?.mm[p.axis])}</output>
                  </label>
                )}
              </div>
              {!webgl ? <div className="viewer-stage"><NoWebGL /></div> : baseline && comparison && (
                <ComparisonPair ref={pair} baseline={baseline} comparison={comparison} plane={plane} single={phone} showing={showing}
                  layout={shownLayout} wipe={wipe} approximation={approx} onLocation={(w, l) => { if (w === 'baseline' || phone) setLoc(l) }} />
              )}
              <div className="pair-foot">
                {shownLayout === 'wipe' && (
                  <label className="range wipe-range">
                    <span>Wipe</span>
                    <input type="range" min={0} max={100} step={1} value={wipe} aria-label="Wipe position" onChange={(e) => setWipe(Number(e.target.value))} />
                    <output className="fig">{wipe}%</output>
                  </label>
                )}
                {baseline && (
                  <p className="panel-note" data-window>
                    Same display window for both Scans: <span className="fig">{fmtNum(baseline.calMin, 0)} – {fmtNum(baseline.calMax, 0)}</span>, so a difference in brightness is in the data, not the display.
                  </p>
                )}
                {!canWipe && !phone && comparison && <p className="panel-note">Wipe is off for this Scan: its slices are on a different grid from the 1 mm Baseline, so side by side is the honest view.</p>}
              </div>
            </div>
          </div>
          <section className="results" aria-labelledby="measured-title">
            <div className="panel">
              <h2 className="panel-title" id="measured-title">Measured against the Baseline</h2>
              {approx
                ? <p className="panel-note">Not measured: Browser Approximations are outside the pre-registered analysis and never appear on Findings.</p>
                : <MetricReadout row={comparison ? metricFor(comparison.id) : undefined} baseline={base} />}
            </div>
            <div className="panel">
              <h2 className="panel-title">CNR by noise level</h2>
              <BarChart title="CNR by noise level" labels={noiseRows.map((r) => `${r.noise_pct}%`)} values={noiseRows.map((r) => r.cnr)}
                highlight={selectedNoise >= 0 ? selectedNoise : null} format={(v) => v.toFixed(1)} tickFormat={(v) => v.toFixed(0)} yLabel="CNR" />
            </div>
            <div className="panel">
              <h2 className="panel-title">NRMSE by noise level</h2>
              <BarChart title="NRMSE by noise level" labels={noiseRows.map((r) => `${r.noise_pct}%`)} values={noiseRows.map((r) => r.nrmse)}
                highlight={selectedNoise >= 0 ? selectedNoise : null} format={(v) => v.toFixed(3)} tickFormat={(v) => v.toFixed(2)} yLabel="NRMSE" />
            </div>
          </section>
        </>
      )}
    </>
  )
}
