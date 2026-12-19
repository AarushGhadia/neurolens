import { formatMetric, type MetricRow } from '../lib/metrics'

const STATUS: Record<string, string> = {
  ok: 'Measured',
  not_applicable_thickness: 'NRMSE not applicable (different grid)',
  incomparable_scaling: 'NRMSE withheld (intensity scale differs)',
  empty_region: 'CNR not computed (empty region)',
  zero_variance: 'CNR not computed (zero variance)',
}

export function rowName(r: MetricRow): string {
  if (r.comparison_type === 'self') return 'Baseline itself'
  if (r.comparison_type === 'noise') return `Noise ${r.noise_pct}%`
  if (r.comparison_type === 'thickness') return `Slice thickness ${r.thickness_mm} mm`
  return `Intensity non-uniformity ${r.inu_pct}%`
}

const count = (n: number | null) => (n === null ? '—' : n.toLocaleString('en'))

/** Every row of results/metrics.json: right-aligned tabular figures, a dash for null, the status in words. */
export function MetricsTable({ rows }: { rows: MetricRow[] }) {
  return (
    <div className="table-wrap">
      <table className="metrics">
        <thead>
          <tr>
            <th scope="col">Comparison Scan</th>
            <th scope="col" className="num">CNR</th>
            <th scope="col" className="num">NRMSE</th>
            <th scope="col" className="num">Pure GM voxels</th>
            <th scope="col" className="num">Pure WM voxels</th>
            <th scope="col" className="num">Brain Mask voxels</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.asset_id}>
              <th scope="row">{rowName(r)}</th>
              <td className="num" data-col="cnr">{formatMetric(r.cnr, 2)}</td>
              <td className="num" data-col="nrmse">{formatMetric(r.nrmse, 3)}</td>
              <td className="num">{count(r.n_gm_voxels)}</td>
              <td className="num">{count(r.n_wm_voxels)}</td>
              <td className="num">{count(r.n_mask_voxels)}</td>
              <td className="status-cell">{STATUS[r.analysis_status] ?? r.analysis_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
