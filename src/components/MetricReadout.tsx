import { fmtNum } from '../lib/format'
import { formatMetric, type MetricRow } from '../lib/metrics'

const STATUS: Record<string, string> = {
  ok: 'Measured as pre-registered.',
  incomparable_scaling: 'NRMSE is not reported: the intensity scale differs from the Baseline (rule R3).',
  not_applicable_thickness: 'NRMSE does not apply: a thicker-slice Scan sits on a different grid, so CNR is measured on its own grid with BrainWeb\u2019s matching tissue maps (rule R1).',
  empty_region: 'CNR is not reported: a tissue region had no voxels (rule R5).',
  zero_variance: 'CNR is not reported: a tissue region had zero variance (rule R5).',
}

/** CNR and NRMSE of the Comparison Scan against the Baseline, with a dash where a value cannot be computed. */
export function MetricReadout({ row, baseline }: { row?: MetricRow; baseline?: MetricRow }) {
  if (!row) return <p className="panel-note">No measurements for this Scan in this build.</p>
  const change = row.cnr !== null && baseline?.cnr ? ((row.cnr - baseline.cnr) / baseline.cnr) * 100 : null
  return (
    <div className="readout-grid">
      <dl className="kpis">
        <div><dt>CNR, gray vs white matter</dt><dd className="fig" data-metric="cnr">{formatMetric(row.cnr, 2)}</dd>
          <dd className="sub">Baseline <span className="fig">{formatMetric(baseline?.cnr ?? null, 2)}</span>{change !== null && <> · <span className="fig">{change > 0 ? '+' : ''}{fmtNum(change, 0)}%</span></>}</dd></div>
        <div><dt>NRMSE vs Baseline</dt><dd className="fig" data-metric="nrmse">{formatMetric(row.nrmse, 3)}</dd>
          <dd className="sub">0 means identical inside the Brain Mask</dd></div>
        <div><dt>Pure gray / white voxels</dt><dd className="fig">{row.n_gm_voxels?.toLocaleString('en') ?? '—'} / {row.n_wm_voxels?.toLocaleString('en') ?? '—'}</dd>
          <dd className="sub">Tissue fraction ≥ 0.9</dd></div>
      </dl>
      <p className="panel-note" data-status>{STATUS[row.analysis_status] ?? row.analysis_status}</p>
    </div>
  )
}
