/// <reference lib="webworker" />
/** Browser Approximations run here so the page stays responsive (FR-311). */
import { addRicianNoise, applyInu, gaussianBlurZ, medianWhere } from './approximate'
import { parseNifti, writeNifti, type NiftiImage } from './nifti'
import type { ApproxRequest, ApproxResponse } from './approximateClient'

const cache = new Map<string, Promise<NiftiImage>>()

async function load(url: string): Promise<NiftiImage> {
  let p = cache.get(url)
  if (!p) {
    p = (async () => {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Download failed (${res.status})`)
      let buf = await res.arrayBuffer()
      const head = new Uint8Array(buf, 0, 2)
      if (head[0] === 0x1f && head[1] === 0x8b)
        buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      return parseNifti(buf)
    })()
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return p
}

self.onmessage = async (e: MessageEvent<ApproxRequest>) => {
  const { id, scanUrl, wmUrl, kind, amount, seed } = e.data
  try {
    const scan = await load(scanUrl)
    let out: Float32Array
    let sigma: number | undefined
    if (kind === 'noise') {
      const wm = await load(wmUrl)
      const median = medianWhere(scan.data, wm.data, 0.9)
      if (!Number.isFinite(median)) throw new Error('No white-matter voxels to scale the noise by')
      sigma = (amount / 100) * median
      out = addRicianNoise(scan.data, sigma, seed)
    } else if (kind === 'blur') {
      out = gaussianBlurZ(scan.data, scan.shape, amount, scan.spacing)
    } else {
      out = applyInu(scan.data, scan.shape, amount)
    }
    const file = writeNifti(scan, out)
    const msg: ApproxResponse = { id, ok: true, file, sigma }
    ;(self as unknown as DedicatedWorkerGlobalScope).postMessage(msg, [file])
  } catch (err) {
    const msg: ApproxResponse = { id, ok: false, error: err instanceof Error ? err.message : String(err) }
    ;(self as unknown as DedicatedWorkerGlobalScope).postMessage(msg)
  }
}
