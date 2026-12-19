import { CONTEXT_LOST } from '../lib/viewerErrors'
import { href } from '../lib/router'

interface Props { state: 'loading' | 'ready' | 'error'; error?: string; drawn?: boolean; onRetry: () => void }

/**
 * The viewer's loading and error states (AC-13, Review Focus 2). Over an empty canvas they fill the stage; while an
 * earlier Scan is still drawn they are a strip along its foot, so the last good Scan stays in view.
 */
export function ViewerOverlay({ state, error, drawn = false, onRetry }: Props) {
  if (state === 'ready') return null
  const cls = drawn ? 'viewer-strip' : 'viewer-overlay'
  if (state === 'loading') return <div className={cls} role="status">Loading the Scan…</div>
  const text = error === CONTEXT_LOST
    ? 'The viewer lost its graphics context, which can happen when a device runs short of memory. Retry draws the Scan again.'
    : `The Scan could not load${error ? ` (${error.slice(0, 120)})` : ''}. Check the connection and try again.${drawn ? ' The Scan shown is the last one that loaded.' : ''}`
  return (
    <div className={cls} role="alert">
      <p>{text}</p>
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
