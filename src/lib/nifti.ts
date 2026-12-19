/** Minimal NIfTI-1 (single-file .nii, little-endian) reading and writing for Browser Approximations. */
import type { Shape } from './approximate'

export interface NiftiImage {
  /** The first 348 bytes, kept so geometry (qform/sform, pixdim) is written back unchanged. */
  header: ArrayBuffer
  shape: Shape
  spacing: Shape
  /** Real values: stored values × scl_slope + scl_inter. */
  data: Float32Array
}

export function parseNifti(buf: ArrayBuffer): NiftiImage {
  const dv = new DataView(buf)
  if (dv.getInt32(0, true) !== 348) throw new Error('Not a little-endian NIfTI-1 file')
  const dim = (i: number) => dv.getInt16(40 + 2 * i, true)
  const shape: Shape = [dim(1), dim(2), dim(3)]
  const spacing: Shape = [1, 2, 3].map((i) => Math.abs(dv.getFloat32(76 + 4 * i, true))) as Shape
  const type = dv.getInt16(70, true)
  const offset = Math.round(dv.getFloat32(108, true))
  const slope = dv.getFloat32(112, true) || 1
  const inter = dv.getFloat32(116, true) || 0
  const n = shape[0] * shape[1] * shape[2]
  const body = buf.slice(offset, offset + n * bytesPer(type))
  const raw = type === 2 ? new Uint8Array(body) : type === 4 ? new Int16Array(body) : type === 512 ? new Uint16Array(body)
    : type === 8 ? new Int32Array(body) : type === 16 ? new Float32Array(body) : type === 64 ? new Float64Array(body) : null
  if (!raw) throw new Error(`Unsupported NIfTI datatype ${type}`)
  const data = new Float32Array(n)
  for (let i = 0; i < n; i++) data[i] = raw[i] * slope + inter
  return { header: buf.slice(0, 348), shape, spacing, data }
}

function bytesPer(type: number): number {
  return ({ 2: 1, 4: 2, 512: 2, 8: 4, 16: 4, 64: 8 } as Record<number, number>)[type] ?? 0
}

/** A float32 .nii with the source header's geometry: no scaling, data starting at byte 352. */
export function writeNifti(source: Pick<NiftiImage, 'header'>, data: Float32Array): ArrayBuffer {
  const out = new ArrayBuffer(352 + data.length * 4)
  new Uint8Array(out).set(new Uint8Array(source.header))
  const dv = new DataView(out)
  dv.setInt16(70, 16, true)            // datatype FLOAT32
  dv.setInt16(72, 32, true)            // bitpix
  dv.setFloat32(108, 352, true)        // vox_offset
  dv.setFloat32(112, 1, true)          // scl_slope
  dv.setFloat32(116, 0, true)          // scl_inter
  dv.setFloat32(124, 0, true)          // cal_max
  dv.setFloat32(128, 0, true)          // cal_min
  new Uint8Array(out, 344, 4).set([0x6e, 0x2b, 0x31, 0]) // "n+1"
  new Float32Array(out, 352).set(data)
  return out
}
