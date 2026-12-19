import { useEffect, useRef, useState } from 'react'

/** Round ticks from 0 that top out at or above `max` (about four steps of 1, 2, 2.5 or 5 × 10^k). */
export function niceTicks(max: number, steps = 4): number[] {
  if (!(max > 0)) return [0, 1]
  const raw = max / steps
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!
  const n = Math.ceil(max / step - 1e-9)
  return Array.from({ length: n + 1 }, (_, i) => Number((i * step).toPrecision(12)))
}

interface Props {
  title: string
  labels: string[]
  values: (number | null)[]
  format: (v: number) => string
  tickFormat?: (v: number) => string
  highlight?: number | null
  height?: number
  xLabel?: string
  yLabel?: string
}

/**
 * Categorical bars in SVG, drawn to the app's chart rules: square bars, a zero baseline, four round gridlines,
 * tabular figures, one optional marked bar. A null value draws no bar and shows a dash (never a zero bar).
 */
export function BarChart({ title, labels, values, format, tickFormat, highlight = null, height = 210, xLabel, yLabel }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(480)
  useEffect(() => {
    const el = box.current
    if (!el || !('ResizeObserver' in window)) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const ticks = niceTicks(Math.max(0, ...values.filter((v): v is number => v !== null)))
  const top = ticks[ticks.length - 1]
  const tf = tickFormat ?? format
  const padL = 12 + Math.max(...ticks.map((t) => tf(t).length)) * 7.4
  const padT = 22, padB = xLabel ? 44 : 26, padR = 4
  const h = height
  const band = (width - padL - padR) / labels.length
  const bw = Math.min(56, band * 0.58)
  const x = (i: number) => padL + band * i + band / 2
  const y = (v: number) => padT + (h - padT - padB) * (1 - v / top)

  return (
    <figure className="bar-chart" aria-label={title}>
      <div ref={box}>
        <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} role="img" aria-label={title}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={width - padR} y1={y(t)} y2={y(t)} className={t === 0 ? 'axis' : 'grid'} />
              <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="tick">{tf(t)}</text>
            </g>
          ))}
          {values.map((v, i) => (
            <g key={labels[i]}>
              {v === null ? (
                <text x={x(i)} y={y(0) - 6} textAnchor="middle" className="value" data-missing="1">—</text>
              ) : (
                <>
                  <rect data-bar data-index={i} data-highlight={highlight === i || undefined} x={x(i) - bw / 2} y={y(v)} width={bw}
                    height={Math.max(0, y(0) - y(v))} aria-label={`${labels[i]}: ${format(v)}`} role="img" />
                  <text x={x(i)} y={y(v) - 6} textAnchor="middle" className="value">{format(v)}</text>
                </>
              )}
              <text x={x(i)} y={h - padB + 18} textAnchor="middle" className="tick">{labels[i]}</text>
            </g>
          ))}
          {xLabel && <text x={padL + (width - padL) / 2} y={h - 6} textAnchor="middle" className="axis-label">{xLabel}</text>}
          {yLabel && <text x={padL - 8} y={10} textAnchor="end" className="axis-label">{yLabel}</text>}
        </svg>
      </div>
    </figure>
  )
}
