import { useEffect, useState } from 'react'
import { formatMetric, metricFor } from '../lib/metrics'

interface Rung { id: string; noisePct: number; url: string; width: number; height: number }

/**
 * The signature: one patch of cortex at z = 0 mm, at every noise level, side by side on one display window,
 * each with its measured gray–white CNR. Choosing a rung opens it as the Comparison Scan.
 */
export function NoiseLadder({ selected, onSelect }: { selected?: string; onSelect?: (id: string) => void }) {
  const [rungs, setRungs] = useState<Rung[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [broken, setBroken] = useState<Set<string>>(() => new Set())
  // Bumped by Retry: refetches the list if it failed, and reloads only the pictures that failed.
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (rungs) return
    setFailed(false)
    fetch(`${import.meta.env.BASE_URL}data/ladder.json`).then((r) => (r.ok ? r.json() : Promise.reject())).then(setRungs, () => setFailed(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])
  const retry = () => { setBroken(new Set()); setAttempt((n) => n + 1) }
  const src = (r: Rung) => `${import.meta.env.BASE_URL}data/${r.url}${attempt ? `?retry=${attempt}` : ''}`
  const max = Math.max(...(rungs ?? []).map((r) => metricFor(r.id)?.cnr ?? 0), 1)
  return (
    <section className="ladder" aria-labelledby="ladder-title">
      <div className="ladder-head">
        <h2 className="panel-title" id="ladder-title">Noise Ladder</h2>
        <p className="panel-note">The same patch of left-hemisphere cortex (axial, z = 0 mm) at each noise level, on one display window. The number under each is its measured gray–white contrast-to-noise ratio.</p>
        {(failed || broken.size > 0) && (
          <div className="ladder-error" role="alert">
            <p>{failed ? 'The Noise Ladder pictures could not load.' : `${broken.size === 1 ? 'One picture' : `${broken.size} pictures`} in the Noise Ladder could not load.`} Check the connection and try again.</p>
            <button type="button" className="btn" onClick={retry}>Retry</button>
          </div>
        )}
      </div>
      <ol className="rungs">
        {(rungs ?? []).map((r) => {
          const cnr = metricFor(r.id)?.cnr ?? null
          return (
            <li key={r.id}>
              <button type="button" className="rung" aria-pressed={selected === r.id} disabled={!onSelect} onClick={() => onSelect?.(r.id)}
                aria-label={`${r.noisePct}% noise, CNR ${formatMetric(cnr, 1)}`}>
                {broken.has(r.id)
                  ? <span className="rung-missing" />
                  : <img key={attempt} src={src(r)} width={r.width} height={r.height} alt=""
                      onError={() => setBroken((b) => new Set(b).add(r.id))} />}
                <span className="rung-label"><span className="fig">{r.noisePct}%</span> noise</span>
                <span className="rung-cnr fig">{formatMetric(cnr, 1)}</span>
                <span className="rung-bar" style={{ width: `${((cnr ?? 0) / max) * 100}%` }} aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
