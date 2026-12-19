let cached: boolean | null = null

/**
 * True when this browser can create a WebGL2 context (the viewer needs one). Probed once per page load, and the
 * probe's context is released at once, so it never counts against the browser's limit on live contexts (iOS Safari).
 */
export function hasWebGL2(): boolean {
  if (cached !== null) return cached
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    cached = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cached = false
  }
  return cached
}
