export type ApproxKind = 'noise' | 'blur' | 'inu'
export interface ApproxRequest { id: number; scanUrl: string; wmUrl: string; kind: ApproxKind; amount: number; seed: number }
export type ApproxResponse = { id: number; ok: true; file: ArrayBuffer; sigma?: number } | { id: number; ok: false; error: string }
export interface ApproxResult { url: string; sigma?: number }

let worker: Worker | null = null
let next = 0
const pending = new Map<number, (r: ApproxResponse) => void>()

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./approximate.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<ApproxResponse>) => {
      pending.get(e.data.id)?.(e.data)
      pending.delete(e.data.id)
    }
  }
  return worker
}

/** Run one Browser Approximation in the worker; resolves to a blob: URL of a float32 .nii on the Scan's own grid. */
export function approximate(req: Omit<ApproxRequest, 'id'>): Promise<ApproxResult> {
  const id = ++next
  return new Promise((resolve, reject) => {
    pending.set(id, (r) => {
      if (!r.ok) return reject(new Error(r.error))
      resolve({ url: URL.createObjectURL(new Blob([r.file], { type: 'application/octet-stream' })), sigma: r.sigma })
    })
    getWorker().postMessage({ ...req, id } satisfies ApproxRequest)
  })
}
