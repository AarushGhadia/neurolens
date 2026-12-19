import NiiVue, {
  DRAG_MODE, MULTIPLANAR_TYPE, OVERLAY_ALPHA_BLEND, OVERLAY_COLOR_BLEND, SHOW_RENDER, SLICE_TYPE,
} from '@niivue/niivue/webgl2'
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { warmedBlobUrl } from '../lib/manifest'
import { CONTEXT_LOST } from '../lib/viewerErrors'

export type Plane = 'axial' | 'coronal' | 'sagittal'
export type SliceView = Plane | 'multiplanar' | 'render'
export type Axis = 0 | 1 | 2 // world x (sagittal), y (coronal), z (axial)
export type ViewerState = 'loading' | 'ready' | 'error'
let created = 0 // viewers created on this page; a viewer shows its number as data-mounts (tests check Retry keeps it)

export interface ViewVolume {
  url: string
  name: string
  colormap?: string
  calMin?: number
  calMax?: number
  opacity?: number
}

export interface ViewerLocation { mm: [number, number, number]; value: number | null }

export interface ViewerHandle {
  /** Move the crosshair `n` voxels along a world axis. */
  step(axis: Axis, n: number): void
  /** Put the crosshair at `mm` on one world axis, keeping the others. */
  setMm(axis: Axis, mm: number): void
  /** Multiply the 2D zoom by `f`, kept between 1 and 8. */
  zoomBy(f: number): void
  /** Back to the whole slice, centred. */
  resetZoom(): void
  /** The underlying NiiVue instance, for linking viewers. */
  instance(): NiiVue | null
  /** Load the wanted volumes again on this same viewer, keeping what is drawn. False when the viewer must be rebuilt. */
  retry(): boolean
}

export const ZOOM_MIN = 1
export const ZOOM_MAX = 8
const zoomText = (z: number) => String(Math.round(z * 100) / 100)

const SLICE: Record<SliceView, number> = {
  axial: SLICE_TYPE.AXIAL, coronal: SLICE_TYPE.CORONAL, sagittal: SLICE_TYPE.SAGITTAL, multiplanar: SLICE_TYPE.MULTIPLANAR,
  render: SLICE_TYPE.RENDER,
}
const THROUGH: Record<SliceView, Axis> = { axial: 2, coronal: 1, sagittal: 0, multiplanar: 2, render: 2 }
/** FR-109: the 3D view opens cut through the front of the head so the brain, not the scalp, is what you see. */
const RENDER_CUT: [number, number, number] = [0.1, 180, 20]

/** Single-hue overlay colormaps; voxels below the 0.05 threshold (calMin) stay transparent. */
export const TISSUE_COLORMAPS: Record<string, [number, number, number]> = {
  nl_gm: [240, 136, 62],   // --tissue-gm
  nl_wm: [141, 180, 255],  // --tissue-wm
  nl_csf: [57, 197, 187],  // --tissue-csf
}

interface Props {
  volumes: ViewVolume[]
  view: SliceView
  label: string
  onLocation?: (loc: ViewerLocation) => void
  /** `drawn` is true while an earlier Scan is still on the canvas (so a status need not cover it). */
  onState?: (state: ViewerState, error?: string, drawn?: boolean) => void
  /** Snap the crosshair to voxel centres (off for a viewer that follows another in world mm). */
  snap?: boolean
  ref?: Ref<ViewerHandle>
}

/**
 * One NiiVue (WebGL2) viewer. The first volume is the Scan, the rest are overlays.
 * Changes to `volumes` are reconciled one at a time on a queue, so rapid switching
 * can never leave an older Scan on screen after a newer one was asked for.
 */
export default function MriViewer({ volumes, view, label, onLocation, onState, snap = true, ref }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nvRef = useRef<NiiVue | null>(null)
  const loaded = useRef<string[]>([])
  const wanted = useRef(volumes)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const cb = useRef({ onLocation, onState })
  cb.current = { onLocation, onState }
  const [attached, setAttached] = useState(false)
  const [state, setState] = useState<ViewerState>('loading')
  const [overlays, setOverlays] = useState(0)
  const [loadedUrl, setLoadedUrl] = useState('')
  const [zoom, setZoom] = useState(1)
  const [mountNo] = useState(() => ++created)
  const drawn = useRef(false)
  const lost = useRef(false)

  const report = (s: ViewerState, err?: string) => { setState(s); cb.current.onState?.(s, err, drawn.current) }

  // Create the viewer once per mount.
  useEffect(() => {
    const canvas = canvasRef.current!
    const nv = new NiiVue({
      backgroundColor: [0, 0, 0, 1],
      crosshairColor: [0.29, 0.54, 0.84, 1],
      crosshairWidth: 1,
      fontColor: [0.54, 0.55, 0.57, 1],
      isOrientationTextVisible: true,
      isOrientCubeVisible: false,
      isColorbarVisible: false,
      isDragDropEnabled: false,
      showRender: SHOW_RENDER.NEVER,
      multiplanarType: MULTIPLANAR_TYPE.AUTO,
      primaryDragMode: DRAG_MODE.crosshair,
      secondaryDragMode: DRAG_MODE.pan,
      isSnapToVoxelCenters: snap,
      volumeOverlayAlphaBlend: OVERLAY_ALPHA_BLEND.UNION,
      volumeOverlayColorBlend: OVERLAY_COLOR_BLEND.OVER,
    })
    let alive = true
    // A lost context leaves a blank canvas: say so, so Retry appears (it rebuilds the viewer on a fresh context).
    const onLost = (e: Event) => {
      e.preventDefault()
      lost.current = true
      drawn.current = false
      report('error', CONTEXT_LOST)
    }
    canvas.addEventListener('webglcontextlost', onLost)
    nv.addEventListener('locationChange', (e) => {
      const d = e.detail
      const v = d.values?.[0]?.value
      cb.current.onLocation?.({ mm: [d.mm[0], d.mm[1], d.mm[2]], value: typeof v === 'number' && Number.isFinite(v) ? v : null })
    })
    // 2D pan and zoom changes, including those a linked viewer pushes in through broadcastTo.
    nv.addEventListener('change', (e) => {
      if (e.detail.property === 'pan2Dxyzmm') setZoom((e.detail.value as ArrayLike<number>)[3])
    })
    nv.attachToCanvas(canvas).then(() => {
      if (!alive) return
      for (const [name, [r, g, b]] of Object.entries(TISSUE_COLORMAPS))
        nv.addColormap(name, { R: [r, r, r], G: [g, g, g], B: [b, b, b], A: [0, 255, 255], I: [0, 1, 255] })
      nvRef.current = nv
      setAttached(true)
    }, (err) => alive && report('error', String(err)))
    return () => {
      alive = false
      canvas.removeEventListener('webglcontextlost', onLost)
      nvRef.current = null
      loaded.current = []
      setAttached(false)
      nv.destroy()
    }
  }, [])

  // Reconcile the wanted volumes, serialised on a queue.
  wanted.current = volumes
  const key = JSON.stringify(volumes)
  useEffect(() => {
    if (!attached) return
    queue.current = queue.current.then(() => reconcile()).catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attached, key])

  async function reconcile() {
    const nv = nvRef.current
    const want = wanted.current
    if (!nv || want.length === 0) return
    const opts = (v: ViewVolume, overlay: boolean) => ({
      url: v.url, name: v.name, colormap: v.colormap ?? 'gray', opacity: v.opacity ?? 1,
      calMin: v.calMin, calMax: v.calMax, isTransparentBelowCalMin: overlay ? true : undefined,
    })
    const before = loaded.current
    try {
      if (loaded.current[0] !== want[0].url) {
        report('loading')
        loaded.current = []
        // A Scan warmed at startup is drawn from the bytes already downloaded (the name keeps its .nii.gz reader).
        const blob = await warmedBlobUrl(want[0].url)
        const first = blob ? { ...opts(want[0], false), url: blob, name: want[0].url.split('/').pop() } : opts(want[0], false)
        try {
          await nv.loadVolumes([first, ...want.slice(1).map((v) => opts(v, true))])
        } finally {
          if (blob) URL.revokeObjectURL(blob)
        }
        if (nvRef.current !== nv) return
        loaded.current = want.map((v) => v.url)
        // A newer Scan was asked for while this one loaded: the queued run will load it; show nothing stale as ready.
        if (wanted.current[0]?.url !== want[0].url) return
        nv.setCrosshairPos(nv.getCrosshairPos()) // emit the first location
      } else {
        // Same Scan: drop overlays no longer wanted (from the end), add new ones.
        for (let i = loaded.current.length - 1; i >= 1; i--) {
          if (!want.some((v) => v.url === loaded.current[i])) {
            await nv.removeVolume(i)
            loaded.current.splice(i, 1)
          }
        }
        for (const v of want.slice(1)) {
          if (!loaded.current.includes(v.url)) {
            await nv.addVolume(opts(v, true))
            loaded.current.push(v.url)
          }
        }
      }
      // Display settings (window, opacity) apply without reloading.
      for (const [i, url] of loaded.current.entries()) {
        const v = want.find((w) => w.url === url)
        if (v) await nv.setVolume(i, { calMin: v.calMin, calMax: v.calMax, opacity: v.opacity ?? 1 })
      }
      setOverlays(loaded.current.length - 1)
      setLoadedUrl(loaded.current[0])
      drawn.current = true
      report('ready')
    } catch (err) {
      // NiiVue's loadVolumes is all-or-nothing: a failed new Scan leaves the previous volumes drawn.
      if (loaded.current.length === 0) loaded.current = before
      setOverlays(Math.max(0, loaded.current.length - 1))
      report('error', err instanceof Error ? err.message : String(err))
    }
  }

  useEffect(() => {
    const nv = nvRef.current
    if (!nv) return
    nv.sliceType = SLICE[view]
    if (view === 'render') {
      nv.clipPlaneColor = [0, 0, 0, -0.05] // shade the cut surface itself, with no coloured sheet over it
      nv.setClipPlanes([RENDER_CUT])
    } else {
      nv.setClipPlanes([])
    }
  }, [view, attached])

  useImperativeHandle(ref, () => ({
    step(axis, n) {
      const d: [number, number, number] = [0, 0, 0]
      d[axis] = n
      nvRef.current?.moveCrosshairInVox(...d)
    },
    setMm(axis, mm) {
      const nv = nvRef.current
      if (!nv) return
      const p = nv.getCrosshairPos()
      p[axis] = mm
      nv.setCrosshairPos(p)
    },
    zoomBy(f) {
      const nv = nvRef.current
      if (!nv) return
      const p = nv.pan2Dxyzmm
      const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, p[3] * f))
      nv.pan2Dxyzmm = [p[0], p[1], p[2], z]
    },
    resetZoom() {
      if (nvRef.current) nvRef.current.pan2Dxyzmm = [0, 0, 0, 1]
    },
    instance: () => nvRef.current,
    retry() {
      if (!nvRef.current || lost.current) return false
      queue.current = queue.current.then(() => reconcile()).catch(() => undefined)
      return true
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])

  function onKeyDown(e: KeyboardEvent) {
    const nv = nvRef.current
    if (!nv || state !== 'ready' || view === 'render') return
    const through = THROUGH[view]
    const moves: Record<string, [Axis, number]> = view === 'multiplanar'
      ? { ArrowUp: [2, 1], ArrowDown: [2, -1], ArrowRight: [0, 1], ArrowLeft: [0, -1], PageUp: [1, 1], PageDown: [1, -1] }
      : { ArrowUp: [through, 1], ArrowDown: [through, -1], ArrowRight: [through, 1], ArrowLeft: [through, -1] }
    const m = moves[e.key]
    if (!m) return
    e.preventDefault()
    const d: [number, number, number] = [0, 0, 0]
    d[m[0]] = m[1]
    nv.moveCrosshairInVox(...d)
  }

  return (
    <div
      className="mri-viewer"
      data-viewer
      data-state={state}
      data-overlays={overlays}
      data-loaded={loadedUrl}
      data-slice={view}
      data-zoom={zoomText(zoom)}
      data-mounts={mountNo}
      tabIndex={0}
      role="group"
      aria-label={`${label}. Arrow keys move through slices.`}
      onKeyDown={onKeyDown}
    >
      <canvas ref={canvasRef} />
    </div>
  )
}
