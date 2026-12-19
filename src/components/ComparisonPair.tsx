import { lazy, Suspense, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { settingsParts } from '../lib/catalogue'
import { fmtNum, fmtTriple } from '../lib/format'
import { dataUrl, type WebAsset } from '../lib/manifest'
import type { Axis, Plane, ViewerHandle, ViewerLocation, ViewerState } from './MriViewer'
import { ViewerOverlay } from './ViewerState'

const MriViewer = lazy(() => import('./MriViewer'))

export type Which = 'baseline' | 'comparison'
export type Layout = 'side' | 'wipe'
export interface PairHandle {
  setMm(axis: Axis, mm: number): void
  centre(mm: [number, number, number]): void
  zoomBy(f: number): void
  resetZoom(): void
}

interface Props {
  baseline: WebAsset
  comparison: WebAsset
  plane: Plane
  /** On a phone one canvas shows one Scan at a time (Review Focus 3). */
  single: boolean
  showing: Which
  /** FR-309: side by side, or one stage with the Baseline drawn left of the wipe line. */
  layout?: Layout
  /** Wipe line position, percent of the stage width from the left. */
  wipe?: number
  onLocation: (which: Which, loc: ViewerLocation) => void
  ref?: Ref<PairHandle>
}

function Settings({ asset }: { asset: WebAsset }) {
  const parts = settingsParts(asset)
  return (
    <p className="settings" data-settings>
      {parts.map((p, i) => (
        <span key={p.text}>{i > 0 && ' · '}{p.changed ? <mark data-changed>{p.text}</mark> : p.text}</span>
      ))}
    </p>
  )
}

function Pane({ which, asset, plane, loc, children }: { which: Which; asset: WebAsset; plane: Plane; loc: ViewerLocation | null; children: ReactNode }) {
  return (
    <section className="pane" data-pane={which} aria-label={which === 'baseline' ? 'Baseline Scan' : 'Comparison Scan'}>
      <header className="pane-head">
        <div>
          <h3>{which === 'baseline' ? 'Baseline Scan' : 'Comparison Scan'}</h3>
          <Settings asset={asset} />
        </div>
        <p className="pane-geom">
          <span className="fig">{fmtTriple(asset.spacingMm, 2)} mm</span>
          <span>
            {(['x', 'y', 'z'] as const).map((l, i) => <span key={l}>{l} <b className="fig" data-coord={l}>{fmtNum(loc?.mm[i])}</b> </span>)}
          </span>
        </p>
      </header>
      <div className="viewer-stage pair-stage" data-view={plane}>{children}</div>
    </section>
  )
}

/** FR-301/302/310: Baseline and Comparison side by side, linked in world mm, both on the shared display window. */
export function ComparisonPair({ baseline, comparison, plane, single, showing, layout = 'side', wipe = 50, onLocation, ref }: Props) {
  const a = useRef<ViewerHandle>(null)
  const b = useRef<ViewerHandle>(null)
  const [locs, setLocs] = useState<Record<Which, ViewerLocation | null>>({ baseline: null, comparison: null })
  const [states, setStates] = useState<Record<Which, { s: ViewerState; err?: string }>>({ baseline: { s: 'loading' }, comparison: { s: 'loading' } })
  const [attempt, setAttempt] = useState(0)
  const lastMm = useRef<[number, number, number] | null>(null)

  const vol = (x: WebAsset) => [{ url: dataUrl(x), name: x.id, calMin: x.calMin ?? undefined, calMax: x.calMax ?? undefined }]
  const located = (w: Which) => (loc: ViewerLocation) => {
    if (w === 'baseline' || single) lastMm.current = loc.mm
    setLocs((p) => ({ ...p, [w]: loc }))
    onLocation(w, loc)
    // broadcastTo moves the other viewer on redraw but fires no locationChange there, so pass the point on
    // explicitly; the other viewer then reports its own value at that point. Skipped when already there.
    if (!single) {
      const other = (w === 'baseline' ? b : a).current?.instance()
      const at = other?.getCrosshairPos()
      if (other && at && at.some((v, i) => Math.abs(v - loc.mm[i]) > 1e-3)) other.setCrosshairPos(loc.mm)
    }
  }
  const stated = (w: Which) => (s: ViewerState, err?: string) => setStates((p) => ({ ...p, [w]: { s, err } }))

  // Link the two viewers once both have a Scan; re-sync the comparison whenever it loads a new one.
  useEffect(() => {
    if (single || states.baseline.s !== 'ready' || states.comparison.s !== 'ready') return
    const na = a.current?.instance(), nb = b.current?.instance()
    if (!na || !nb) return
    const opts = { crosshair: true, '2d': true }
    na.broadcastTo(nb, opts)
    nb.broadcastTo(na, opts)
    nb.setCrosshairPos(na.getCrosshairPos())
  }, [single, states.baseline.s, states.comparison.s, comparison.id])

  // One canvas: after switching Scans, return to the same point.
  useEffect(() => {
    if (single && states.baseline.s === 'ready' && lastMm.current) a.current?.instance()?.setCrosshairPos(lastMm.current)
  }, [single, showing, states.baseline.s])

  useImperativeHandle(ref, () => ({
    setMm: (axis, mm) => a.current?.setMm(axis, mm),
    centre: (mm) => a.current?.instance()?.setCrosshairPos(mm),
    zoomBy: (f) => a.current?.zoomBy(f),
    resetZoom: () => a.current?.resetZoom(),
  }), [])

  const retry = () => setAttempt((n) => n + 1)

  if (single) {
    const asset = showing === 'baseline' ? baseline : comparison
    return (
      <div className="pair single">
        <Pane which={showing} asset={asset} plane={plane} loc={locs[showing]}>
          <Suspense fallback={<div className="viewer-overlay" role="status">Loading the viewer…</div>}>
            <MriViewer key={attempt} ref={a} volumes={vol(asset)} view={plane} label={`${showing} Scan`}
              onLocation={located(showing)} onState={stated('baseline')} />
            <ViewerOverlay state={states.baseline.s} error={states.baseline.err} onRetry={retry} />
          </Suspense>
        </Pane>
      </div>
    )
  }
  const wiping = layout === 'wipe'
  return (
    <div className="pair" data-mode={layout} style={wiping ? ({ '--wipe': `${wipe}%` } as CSSProperties) : undefined}>
      {wiping && (
        <div className="wipe-key" aria-hidden="true">
          <span>Baseline Scan</span><span>Comparison Scan</span>
        </div>
      )}
      <Pane which="baseline" asset={baseline} plane={plane} loc={locs.baseline}>
        <Suspense fallback={<div className="viewer-overlay" role="status">Loading the viewer…</div>}>
          <MriViewer key={`a${attempt}`} ref={a} volumes={vol(baseline)} view={plane} label="Baseline Scan"
            onLocation={located('baseline')} onState={stated('baseline')} />
          <ViewerOverlay state={states.baseline.s} error={states.baseline.err} onRetry={retry} />
        </Suspense>
      </Pane>
      <Pane which="comparison" asset={comparison} plane={plane} loc={locs.comparison}>
        <Suspense fallback={<div className="viewer-overlay" role="status">Loading the viewer…</div>}>
          <MriViewer key={`b${attempt}`} ref={b} volumes={vol(comparison)} view={plane} label="Comparison Scan" snap={false}
            onLocation={located('comparison')} onState={stated('comparison')} />
          <ViewerOverlay state={states.comparison.s} error={states.comparison.err} onRetry={retry} />
        </Suspense>
      </Pane>
      {wiping && <div className="wipe-line" aria-hidden="true" />}
    </div>
  )
}
