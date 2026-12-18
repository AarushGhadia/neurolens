/** Geometry checks on manifest records (FR-204): never overlay a map on a grid it was not made for. */

export interface Grid {
  shape: [number, number, number]      // world X, Y, Z order
  spacingMm: [number, number, number]  // world X, Y, Z order
  affine?: number[][]                  // stored-array voxel → world mm
}

const close = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol

/** Why `overlay` cannot be drawn on `base`, or null if the two grids match. */
export function gridMismatch(base: Grid, overlay: Grid): string | null {
  if (!base.spacingMm.every((v, i) => close(v, overlay.spacingMm[i]))) return 'voxel spacing differs'
  if (!base.shape.every((v, i) => v === overlay.shape[i])) return 'grid size differs'
  if (!base.affine || !overlay.affine) return 'grid position unknown'
  if (!base.affine.every((row, i) => row.every((v, j) => close(v, overlay.affine![i][j])))) return 'grid position differs'
  return null
}

/** [min, max] world mm of voxel centres along X, Y and Z. */
export function worldExtent(grid: Grid): [[number, number], [number, number], [number, number]] {
  const A = grid.affine
  if (!A) throw new Error('worldExtent needs an affine')
  // Array dimensions in stored order: recover them from the world-order shape via the affine's axis mapping.
  const dims = [0, 1, 2].map((j) => {
    const world = [0, 1, 2].reduce((best, i) => (Math.abs(A[i][j]) > Math.abs(A[best][j]) ? i : best), 0)
    return grid.shape[world]
  })
  const corners: number[][] = []
  for (const i of [0, dims[0] - 1]) for (const j of [0, dims[1] - 1]) for (const k of [0, dims[2] - 1])
    corners.push([0, 1, 2].map((r) => A[r][0] * i + A[r][1] * j + A[r][2] * k + A[r][3]))
  const ext = [0, 1, 2].map((r) => [Math.min(...corners.map((c) => c[r])), Math.max(...corners.map((c) => c[r]))])
  return ext as [[number, number], [number, number], [number, number]]
}
