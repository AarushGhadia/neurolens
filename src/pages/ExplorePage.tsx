import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { Axis, SliceView, ViewerHandle, ViewerLocation, ViewerState, ViewVolume } from '../components/MriViewer'
import { LabelScheme, ModelSwitch } from '../components/ModelSwitch'
import { ModalitySwitch, MODALITIES, type Modality } from '../components/ModalitySwitch'
import { ScanMetadata } from '../components/ScanMetadata'
import { PageHeader } from '../components/Shell'
import { TissueControls, TISSUES, type Tissue, type TissueSettings } from '../components/TissueControls'
import { TissueVolumes } from '../components/TissueVolumes'
import { NoWebGL, ViewerOverlay } from '../components/ViewerState'
import { ZoomControls } from '../components/ZoomControls'
import { fmtNum } from '../lib/format'
import { gridMismatch, sameSpace, worldExtent } from '../lib/geometry'
import { modelName } from '../lib/labels'
import { BASELINE_ID, dataUrl, loadWebManifest, warmScan, type WebAsset } from '../lib/manifest'
import { hasWebGL2 } from '../lib/webgl'
import { usePhone } from '../lib/usePhone'

// Start the network work as soon as this page's code arrives, before the first render: the viewer's code, the
// manifest and the Baseline Scan download in parallel instead of one after another (NFR: drawn within 3 s).
// A browser without WebGL2 cannot draw them, so it downloads neither.
const viewerModule = hasWebGL2() ? import('../components/MriViewer') : null
const MriViewer = lazy(() => viewerModule ?? import('../components/MriViewer'))
if (hasWebGL2()) loadWebManifest().then((all) => { const b = all.find((a) => a.id === BASELINE_ID); if (b) warmScan(b) }, () => {})

const AXES: { axis: Axis; plane: string; letter: 'x' | 'y' | 'z' }[] = [
  { axis: 2, plane: 'Axial', letter: 'z' },
  { axis: 1, plane: 'Coronal', letter: 'y' },
  { axis: 0, plane: 'Sagittal', letter: 'x' },
]

export default function ExplorePage() {
  const phone = usePhone()
  const [assets, setAssets] = useState<WebAsset[] | null>(null)
  const [manifestError, setManifestError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState<SliceView>(phone ? 'axial' : 'multiplanar')
  const [loc, setLoc] = useState<ViewerLocation | null>(null)
  const [vstate, setVstate] = useState<{ s: ViewerState; err?: string; drawn?: boolean }>({ s: 'loading' })
  const [tissue, setTissue] = useState<TissueSettings>({ gm: false, wm: false, csf: false, opacity: 0.45 })
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(100)
  const [modality, setModality] = useState<Modality>('T1')
  const [model, setModel] = useState('standard')
  const viewer = useRef<ViewerHandle>(null)
  const webgl = useMemo(hasWebGL2, [])

  useEffect(() => { if (phone && (view === 'multiplanar' || view === 'render')) setView('axial') }, [phone, view])

  useEffect(() => {
    setManifestError(null)
    loadWebManifest().then(setAssets, (e: Error) => setManifestError(e.message))
  }, [attempt])

  // Standard Model: T1, T2 and PD share one grid. Subject models (P2) have one T1 Scan each.
  const standard = model === 'standard'
  const models = ['standard', ...[...new Set((assets ?? []).filter((a) => a.kind === 'scan' && a.model !== 'standard').map((a) => a.model))].sort()]
  const t1 = assets?.find((a) => a.id === BASELINE_ID)
  const scanId = (m: Modality) => BASELINE_ID.replace(/^t1_/, `${m.toLowerCase()}_`)
  const available = standard ? MODALITIES.map((m) => m.key).filter((m) => assets?.some((a) => a.id === scanId(m))) : (['T1'] as Modality[])
  const base = standard
    ? assets?.find((a) => a.id === scanId(modality)) ?? t1
    : assets?.find((a) => a.kind === 'scan' && a.model === model)
  const modName = MODALITIES.find((m) => m.key === (base?.modality ?? 'T1'))?.name ?? 'T1-weighted'
  const chooseModel = (m: string) => { setModel(m); if (m !== 'standard') setModality('T1') }
  const maps = Object.fromEntries(TISSUES.map((t) => [t.key, standard
    ? assets?.find((a) => a.id === `tissue_${t.key}`)
    : assets?.find((a) => a.kind === 'tissue_fuzzy' && a.model === model && a.tissue === t.key)])) as Record<Tissue, WebAsset | undefined>
  const problems: Partial<Record<Tissue, string>> = {}
  for (const t of TISSUES) {
    const m = maps[t.key]
    // FR-204 exact grid on the Standard Model; a subject's maps are on their own grid and are resampled for display.
    if (base) problems[t.key] = !m ? 'map missing from this build' : (standard ? gridMismatch(base, m) : sameSpace(base, m)) ?? undefined
  }

  // Window from brightness (shift) and contrast (narrowing), around the shared default window.
  const c0 = base ? ((base.calMin ?? 0) + (base.calMax ?? 1)) / 2 : 0
  const w0 = base ? (base.calMax ?? 1) - (base.calMin ?? 0) : 1
  const width = (w0 * 100) / contrast
  const centre = c0 - (brightness / 100) * (w0 / 2)
  const calMin = centre - width / 2
  const calMax = centre + width / 2

  const volumes: ViewVolume[] = useMemo(() => {
    if (!base) return []
    const list: ViewVolume[] = [{ url: dataUrl(base), name: base.id, calMin, calMax }]
    for (const t of TISSUES) {
      const m = maps[t.key]
      if (tissue[t.key] && m && !problems[t.key])
        list.push({ url: dataUrl(m), name: m.id, colormap: `nl_${t.key}`, calMin: 0.05, calMax: 1, opacity: tissue.opacity })
    }
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base?.url, calMin, calMax, tissue, JSON.stringify(problems)])

  const drawn = volumes.length - 1
  const extent = base?.affine ? worldExtent(base) : null
  const reset = () => { setBrightness(0); setContrast(100); viewer.current?.resetZoom() }

  return (
    <>
      <PageHeader
        title="Explore Brain"
        status={standard
          ? `Simulated normal-brain MRI · BrainWeb Standard Model · ${modName}, 1 mm slices, no noise`
          : `Simulated normal-brain MRI · BrainWeb ${modelName(model)} (20 normal models) · ${modName}, 1 mm`}
        actions={<button type="button" className="btn" onClick={reset}>Reset view</button>}
      />
      {manifestError ? (
        <div className="inline-panel" role="alert">
          <p>The list of Scans could not load ({manifestError}).</p>
          <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
        </div>
      ) : (
        <div className="explore">
          <section className="viewer-panel" aria-label="Slice viewer">
            <div className="viewer-bar">
              <div className="plane-tabs" role="radiogroup" aria-label="Plane">
                {(phone ? [] : [['multiplanar', 'All three']] as [SliceView, string][]).concat(
                  [['axial', 'Axial'], ['coronal', 'Coronal'], ['sagittal', 'Sagittal']] as [SliceView, string][],
                  phone ? [] : [['render', '3D']] as [SliceView, string][],
                ).map(([v, name]) => (
                  <label key={v} className="tab">
                    <input type="radio" name="plane" value={v} checked={view === v} onChange={() => setView(v)} />
                    <span>{name}</span>
                  </label>
                ))}
              </div>
              <ZoomControls target={viewer} disabled={vstate.s !== 'ready'} />
              <p className="readout" aria-live="polite">
                {AXES.slice().reverse().map(({ axis, letter }) => (
                  <span key={letter}>{letter} <b className="fig" data-coord={letter}>{fmtNum(loc?.mm[axis])}</b></span>
                ))}
                <span>mm</span>
                <span>intensity <b className="fig">{fmtNum(loc?.value, 0)}</b></span>
              </p>
            </div>
            <div className="viewer-stage" data-view={view}>
              {!webgl ? <NoWebGL /> : base && (
                <Suspense fallback={<div className="viewer-overlay" role="status">Loading the viewer…</div>}>
                  <MriViewer
                    key={attempt}
                    ref={viewer}
                    volumes={volumes}
                    view={view}
                    label={standard ? `Standard Model ${modName} Scan, 1 mm, no noise` : `${modelName(model)} ${modName} Scan, 1 mm`}
                    onLocation={setLoc}
                    onState={(s, err, drawn) => setVstate({ s, err, drawn })}
                  />
                  <ViewerOverlay state={vstate.s} error={vstate.err} drawn={vstate.drawn}
                    onRetry={() => { if (!viewer.current?.retry()) { setVstate({ s: 'loading' }); setAttempt((n) => n + 1) } }} />
                </Suspense>
              )}
            </div>
            <div className="viewer-foot">
              {drawn > 0 && (
                <ul className="legend" data-legend aria-label="Overlay legend">
                  {TISSUES.filter((t) => volumes.some((v) => v.name === maps[t.key]?.id)).map((t) => (
                    <li key={t.key}><span className={`swatch swatch-${t.key}`} aria-hidden="true" />{t.name}</li>
                  ))}
                </ul>
              )}
              {extent && webgl && (
                <div className="slice-sliders">
                  {AXES.map(({ axis, plane, letter }) => (
                    <label key={letter} className="range">
                      <span>{plane}</span>
                      <input type="range" aria-label={`${plane} slice (${letter}, mm)`} min={extent[axis][0]} max={extent[axis][1]} step={1}
                        value={loc ? loc.mm[axis] : (extent[axis][0] + extent[axis][1]) / 2}
                        disabled={vstate.s !== 'ready'}
                        onChange={(e) => viewer.current?.setMm(axis, Number(e.target.value))} />
                      <output className="fig">{fmtNum(loc?.mm[axis])}</output>
                    </label>
                  ))}
                </div>
              )}
              <p className="hint">{view === 'render'
                ? 'Drag to rotate; scroll to zoom. The 3D view is cut open at the front so the brain shows; the slice sliders still move the crosshair.'
                : 'Click to place the crosshair. Arrow keys move through slices; scroll or pinch to zoom, right-drag to pan.'}</p>
            </div>
            <div className="below-viewer">
              {base && <ScanMetadata asset={base} />}
              {standard
                ? <TissueVolumes />
                : <LabelScheme model={model} panel />}
            </div>
          </section>

          <aside className="controls">
            {models.length > 1 && <ModelSwitch value={model} models={models} onChange={chooseModel} />}
            <ModalitySwitch value={modality} available={available} onChange={setModality} />
            <section className="panel" aria-labelledby="display-title">
              <h2 className="panel-title" id="display-title">Display</h2>
              <label className="range">
                <span>Brightness</span>
                <input type="range" min={-100} max={100} step={1} value={brightness} aria-label="Brightness" onChange={(e) => setBrightness(Number(e.target.value))} />
                <output className="fig">{brightness > 0 ? '+' : ''}{fmtNum(brightness, 0)}</output>
              </label>
              <label className="range">
                <span>Contrast</span>
                <input type="range" min={25} max={400} step={1} value={contrast} aria-label="Contrast" onChange={(e) => setContrast(Number(e.target.value))} />
                <output className="fig">{contrast}%</output>
              </label>
              <p className="panel-note">Display window <span className="fig" data-testid="window">{fmtNum(calMin, 0)} – {fmtNum(calMax, 0)}</span>. Changing it never changes the data or the measurements.</p>
            </section>
            <TissueControls value={tissue} onChange={setTissue} problems={problems} drawn={drawn}>
              {!standard && <p className="panel-note">This model's Tissue Maps are on BrainWeb's 0.5 mm grid (shipped averaged to 1 mm) and are resampled onto the Scan's grid for display.</p>}
              {standard && <LabelScheme model={model} />}
            </TissueControls>
          </aside>
        </div>
      )}
    </>
  )
}
