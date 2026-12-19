import { useEffect, useRef, useState } from 'react'
import { approximate, type ApproxKind } from '../lib/approximateClient'

export const APPROX_CAPTION = 'Approximation made in your browser, not a BrainWeb simulation'
export interface Approximation { url: string; label: string }

const KINDS: { kind: ApproxKind; name: string; unit: string; min: number; max: number; start: number }[] = [
  { kind: 'noise', name: 'Noise', unit: '%', min: 1, max: 15, start: 5 },
  { kind: 'blur', name: 'Thicker slices', unit: 'mm', min: 2, max: 9, start: 5 },
  { kind: 'inu', name: 'Non-uniformity', unit: '%', min: 5, max: 40, start: 20 },
]

function describe(kind: ApproxKind, amount: number, sigma?: number): string {
  if (kind === 'noise') return `Baseline + ${amount}% Rician noise${sigma !== undefined ? ` (σ ${sigma.toFixed(1)})` : ''}`
  if (kind === 'blur') return `Baseline blurred along z, FWHM ${amount} mm (grid stays 1 mm)`
  return `Baseline × a smooth ${amount}% brightness field`
}

interface Props {
  scanUrl: string
  wmUrl: string
  active: boolean
  /** Changes whenever a Scan is chosen or the page is reset: an approximation started before that is dropped. */
  choice: number
  onShow: (a: Approximation) => void
  onClear: () => void
}

/** FR-311: rough, clearly labelled imitations made from the Baseline Scan in a Web Worker. Never measured. */
export function ApproximationPanel({ scanUrl, wmUrl, active, choice, onShow, onClear }: Props) {
  const [kind, setKind] = useState<ApproxKind>('noise')
  const [amounts, setAmounts] = useState<Record<ApproxKind, number>>({ noise: 5, blur: 5, inu: 20 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const alive = useRef(true)
  useEffect(() => () => { alive.current = false }, [])
  const latest = useRef(choice)
  latest.current = choice
  const k = KINDS.find((x) => x.kind === kind)!
  const amount = amounts[kind]

  const run = async () => {
    setBusy(true)
    setError(null)
    const startedAt = latest.current
    try {
      const r = await approximate({ scanUrl, wmUrl, kind, amount, seed: 1 })
      // Review Focus 1: a Scan chosen while this was being made wins; the late approximation is discarded.
      if (alive.current && latest.current === startedAt) onShow({ url: r.url, label: describe(kind, amount, r.sigma) })
      else URL.revokeObjectURL(r.url)
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  return (
    <section className="panel approx" aria-labelledby="approx-title">
      <h2 className="panel-title" id="approx-title">Browser Approximation</h2>
      <p className="panel-note">A rough imitation of one Imaging Condition, made from the Baseline Scan in your browser. It is not a BrainWeb simulation, and it is never measured or shown on Findings.</p>
      <div className="chips" role="radiogroup" aria-label="Approximation">
        {KINDS.map((x) => (
          <label key={x.kind} className="tab chip">
            <input type="radio" name="approx" checked={kind === x.kind} onChange={() => setKind(x.kind)} />
            <span>{x.name}</span>
          </label>
        ))}
      </div>
      <label className="range approx-range">
        <span>{kind === 'blur' ? 'FWHM' : 'Amount'}</span>
        <input type="range" min={k.min} max={k.max} step={1} value={amount} aria-label={`${k.name} amount (${k.unit})`}
          onChange={(e) => setAmounts((a) => ({ ...a, [kind]: Number(e.target.value) }))} />
        <output className="fig">{amount}{k.unit === 'mm' ? ' mm' : '%'}</output>
      </label>
      <div className="approx-actions">
        <button type="button" className="btn" onClick={run} disabled={busy}>
          {busy ? 'Making it…' : active ? 'Update approximation' : 'Show approximation'}
        </button>
        {active && <button type="button" className="btn ghost" onClick={onClear}>Back to BrainWeb Scans</button>}
      </div>
      {error && <p className="inline-error" role="alert">Could not make the approximation ({error}).</p>}
    </section>
  )
}
