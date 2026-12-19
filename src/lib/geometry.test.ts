import { describe, expect, it } from 'vitest'
import { gridMismatch, worldExtent } from './geometry'

const AFF = [[0, 0, 1, -90], [0, 1, 0, -126], [1, 0, 0, -72], [0, 0, 0, 1]]
const g = (o: object = {}) => ({ shape: [181, 217, 181] as [number, number, number], spacingMm: [1, 1, 1] as [number, number, number], affine: AFF, ...o })

describe('gridMismatch', () => {
  it('accepts identical grids', () => expect(gridMismatch(g(), g())).toBeNull())
  it('flags different spacing', () => expect(gridMismatch(g(), g({ spacingMm: [2, 2, 2] }))).toMatch(/spacing/))
  it('flags different shape', () => expect(gridMismatch(g(), g({ shape: [60, 217, 181] }))).toMatch(/size/))
  it('flags a shifted origin', () => {
    const moved = AFF.map((r) => [...r]); moved[0][3] = -80
    expect(gridMismatch(g(), g({ affine: moved }))).toMatch(/position/)
  })
  it('flags a missing affine rather than assuming alignment', () => expect(gridMismatch(g(), g({ affine: undefined }))).toMatch(/position/))
})

describe('worldExtent', () => {
  it('gives the voxel-centre range of each world axis', () => {
    expect(worldExtent(g())).toEqual([[-90, 90], [-126, 90], [-72, 108]])
  })
  it('handles a thick-slice grid stored z-first', () => {
    const thick = AFF.map((r) => [...r]); thick[2][0] = 3
    expect(worldExtent(g({ shape: [181, 217, 60], spacingMm: [1, 1, 3], affine: thick }))[2]).toEqual([-72, 105])
  })
})

import { sameSpace } from './geometry'

describe('sameSpace', () => {
  const grid = (start: number, spacing = 1) => ({
    shape: [181, 217, 181] as [number, number, number], spacingMm: [spacing, spacing, spacing] as [number, number, number],
    affine: [[spacing, 0, 0, start], [0, spacing, 0, start - 36], [0, 0, spacing, start + 18], [0, 0, 0, 1]],
  })
  it('accepts two grids over the same box, offset by less than one voxel', () => {
    expect(sameSpace(grid(-89.75), grid(-90))).toBeNull()
  })
  it('rejects a grid shifted by more than one voxel', () => {
    expect(sameSpace(grid(-88), grid(-90))).toMatch(/position/)
  })
  it('rejects a grid without a position', () => {
    expect(sameSpace(grid(-90), { shape: [181, 217, 181], spacingMm: [1, 1, 1] })).toMatch(/unknown/)
  })
})
