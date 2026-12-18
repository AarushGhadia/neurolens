import { useEffect, useRef } from 'react'
import '../vendor/charts.js'

interface Props {
  labels: string[]
  values: number[]
  highlight?: number | null
  digits?: number
  height?: number
  label: string
}

/** A bar chart drawn by the design system's charts.js: square bars, one marked bar, a real y-scale. */
export function BarChart({ labels, values, highlight = null, digits = 1, height = 180, label }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const key = JSON.stringify([labels, values, highlight, digits, height])
  useEffect(() => {
    if (!el.current) return
    window.Charts.bars(el.current, { labels, values, highlight, height, format: (v: number) => v.toFixed(digits) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return <div ref={el} className="chart" role="img" aria-label={label} />
}
