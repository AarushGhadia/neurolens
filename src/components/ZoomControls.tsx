import type { RefObject } from 'react'

interface Zoomable { zoomBy(f: number): void; resetZoom(): void }

/** FR-107: zoom buttons beside the wheel/pinch zoom and right-drag pan NiiVue already provides. */
export function ZoomControls({ target, disabled }: { target: RefObject<Zoomable | null>; disabled?: boolean }) {
  return (
    <div className="zoom" role="group" aria-label="Zoom">
      <button type="button" className="btn icon-btn" aria-label="Zoom out" disabled={disabled} onClick={() => target.current?.zoomBy(1 / 1.25)}>−</button>
      <button type="button" className="btn icon-btn" aria-label="Zoom in" disabled={disabled} onClick={() => target.current?.zoomBy(1.25)}>+</button>
      <button type="button" className="btn" aria-label="Reset zoom" disabled={disabled} onClick={() => target.current?.resetZoom()}>Fit</button>
    </div>
  )
}
