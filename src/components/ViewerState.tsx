import { href } from '../lib/router'

/** The viewer's loading and error states, drawn over the canvas area. */
export function ViewerOverlay({ state, error, onRetry }: { state: 'loading' | 'ready' | 'error'; error?: string; onRetry: () => void }) {
  if (state === 'ready') return null
  if (state === 'loading') return <div className="viewer-overlay" role="status">Loading the Scan…</div>
  return (
    <div className="viewer-overlay" role="alert">
      <p>The Scan could not load{error ? ` (${error.slice(0, 120)})` : ''}. Check the connection and try again.</p>
      <button type="button" className="btn" onClick={onRetry}>Retry</button>
    </div>
  )
}

/** Shown instead of the viewer when the browser has no WebGL2 (Review Focus 4). */
export function NoWebGL() {
  return (
    <div className="no-webgl" role="note">
      <p>The slice viewer needs WebGL2, which this browser does not provide. Try a current version of Chrome, Edge, Firefox or Safari.</p>
      <p>The results do not need it: <a href={href('findings')}>read the Findings</a> or <a href={href('about')}>the methods</a>.</p>
    </div>
  )
}
