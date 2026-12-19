import { BarChart } from '../components/charts/BarChart'
import { MetricsTable } from '../components/MetricsTable'
import { NoiseLadder } from '../components/NoiseLadder'
import { PageHeader } from '../components/Shell'
import { toCsv } from '../lib/csv'
import { hypothesisOutcomes, pureVolumeMl, series } from '../lib/findings'
import { fmtNum } from '../lib/format'
import { formatMetric, metrics } from '../lib/metrics'
import { href } from '../lib/router'

const noise = series(metrics, 'noise')
const thick = series(metrics, 'thickness')
const inu = series(metrics, 'inu')
const outcomes = hypothesisOutcomes(metrics)
const first = noise[0], last = noise[noise.length - 1]
const pct = (a: number | null, b: number | null) => (a && b !== null ? fmtNum((1 - b / a) * 100, 0) : '—')
const pureMl = (r: (typeof thick)[number]) => {
  const g = pureVolumeMl(r, 'gm'), w = pureVolumeMl(r, 'wm')
  return g === null || w === null ? null : g + w
}
/** FR-406: the same bytes as results/metrics.csv, built from the bundled metrics (no extra request). */
const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(toCsv(metrics))}`
const f2 = (v: number) => v.toFixed(2)
const f3 = (v: number) => v.toFixed(3)

function Verdict({ v }: { v: boolean | null }) {
  return <span className="verdict" data-verdict={String(v)}>{v === null ? 'Not decided (a value is missing)' : v ? 'Supported by these numbers' : 'Not supported by these numbers'}</span>
}

export default function FindingsPage() {
  const thin = thick[0], thickest = thick[thick.length - 1]
  const inu0 = inu[0], inu20 = inu[inu.length - 1]
  return (
    <>
      <PageHeader title="Findings" />
      <p className="finding">
        In BrainWeb's simulated normal brain, gray–white contrast-to-noise ratio fell from {formatMetric(first.cnr, 1)} at {first.noise_pct}% noise
        to {formatMetric(last.cnr, 1)} at {last.noise_pct}%, and it fell again at every step in between.
      </p>

      <section className="intro-grid" aria-labelledby="q-title">
        <div className="prose">
          <h2 id="q-title">The question</h2>
          <p>How do simulated MRI noise, slice thickness and intensity non-uniformity change how well gray and white matter can be told apart, compared with a clean Baseline Scan?</p>
          <p>Every Comparison Scan was measured against the same Baseline Scan (T1-weighted, 1 mm slices, no noise, no non-uniformity) and differs from it in exactly one Imaging Condition. The rules were written down and committed before any real data was analysed (<a href="https://github.com/AarushGhadia/neurolens/blob/main/docs/preregistration.md">pre-registration</a>).</p>
        </div>
        <dl className="defs">
          <div><dt>CNR</dt><dd>Contrast-to-noise ratio: the gap between mean gray- and white-matter intensity, divided by their pooled spread. Measured only in voxels that are at least 90% one tissue. Higher means the tissues are easier to tell apart.</dd></div>
          <div><dt>NRMSE</dt><dd>Normalised root-mean-square error against the Baseline, inside the Brain Mask, divided by the Baseline's 1st-to-99th percentile range. Zero means identical.</dd></div>
          <div><dt>Pure-tissue volume</dt><dd>Voxels at least 90% gray or white matter, times the voxel volume. Thick slices blur tissues together, so fewer voxels stay pure.</dd></div>
        </dl>
      </section>

      <NoiseLadder />

      <section className="finding-section" aria-labelledby="noise-title">
        <div className="prose">
          <h2 id="noise-title">Noise</h2>
          <p>Raising noise from {first.noise_pct}% to {last.noise_pct}% cut CNR by {pct(first.cnr, last.cnr)}%, while NRMSE grew from {formatMetric(first.nrmse, 3)} to {formatMetric(last.nrmse, 3)}. BrainWeb's noise percentage is a setting of the simulator, relative to white-matter signal, not a measured score.</p>
        </div>
        <div className="chart-pair">
          <BarChart title="CNR by noise level" labels={noise.map((r) => `${r.noise_pct}%`)} values={noise.map((r) => r.cnr)} format={f2}
            tickFormat={(v) => v.toFixed(0)} xLabel="Noise (% of white-matter signal)" yLabel="CNR" />
          <BarChart title="NRMSE by noise level" labels={noise.map((r) => `${r.noise_pct}%`)} values={noise.map((r) => r.nrmse)} format={f3}
            tickFormat={(v) => v.toFixed(2)} xLabel="Noise (% of white-matter signal)" yLabel="NRMSE" />
        </div>
      </section>

      <section className="finding-section" aria-labelledby="thick-title">
        <div className="prose">
          <h2 id="thick-title">Slice thickness</h2>
          <p>Going from {thin.thickness_mm} mm to {thickest.thickness_mm} mm slices, CNR fell from {formatMetric(thin.cnr, 1)} to {formatMetric(thickest.cnr, 1)}, and the volume of tissue that stayed pure shrank from {fmtNum(pureMl(thin), 0)} mL to {fmtNum(pureMl(thickest), 0)} mL: thick slices average neighbouring tissues together (partial-volume averaging).</p>
          <p className="note">NRMSE is not applicable here: comparing a thick-slice Scan with the 1 mm Baseline would require resampling one onto the other's grid. Each thickness was measured on its own grid with BrainWeb's matching tissue maps.</p>
        </div>
        <div className="chart-pair">
          <BarChart title="CNR by slice thickness" labels={thick.map((r) => `${r.thickness_mm} mm`)} values={thick.map((r) => r.cnr)} format={f2}
            tickFormat={(v) => v.toFixed(0)} xLabel="Slice thickness" yLabel="CNR" />
          <BarChart title="Pure gray and white matter by slice thickness" labels={thick.map((r) => `${r.thickness_mm} mm`)} values={thick.map(pureMl)}
            format={(v) => v.toFixed(0)} xLabel="Slice thickness" yLabel="mL" />
        </div>
      </section>

      <section className="finding-section" aria-labelledby="inu-title">
        <div className="prose">
          <h2 id="inu-title">Intensity non-uniformity</h2>
          <p>A {inu20.inu_pct}% slow brightness drift across the head lowered CNR from {formatMetric(inu0.cnr, 1)} to {formatMetric(inu20.cnr, 1)} with no added noise at all, because the same tissue no longer has the same brightness everywhere. NRMSE against the Baseline was {formatMetric(inu20.nrmse, 3)}.</p>
        </div>
        <div className="chart-pair">
          <BarChart title="CNR with and without intensity non-uniformity" labels={inu.map((r) => `INU ${r.inu_pct}%`)} values={inu.map((r) => r.cnr)}
            format={f2} tickFormat={(v) => v.toFixed(0)} yLabel="CNR" />
        </div>
      </section>

      <section className="finding-section" aria-labelledby="h-title">
        <div className="prose">
          <h2 id="h-title">The pre-registered predictions</h2>
          <p>Judged only by direction. No significance test was run: these are repeated conditions of one simulated brain, not a sample of people.</p>
        </div>
        <ol className="outcomes">
          <li><p><b>H1, noise.</b> CNR falls and NRMSE rises as noise goes from {first.noise_pct}% to {last.noise_pct}%.</p><Verdict v={outcomes.H1.supported} /></li>
          <li><p><b>H2, thickness.</b> Fewer voxels stay at least 90% one tissue as slices get thicker.</p><Verdict v={outcomes.H2.supported} /></li>
          <li><p><b>H3, non-uniformity.</b> {inu20.inu_pct}% INU lowers CNR compared with the Baseline.</p><Verdict v={outcomes.H3.supported} /></li>
        </ol>
      </section>

      <section className="finding-section stacked" aria-labelledby="table-title">
        <div className="section-head">
          <h2 id="table-title">All measurements</h2>
          <a className="btn" href={csvHref} download="neurolens-metrics.csv">Download CSV</a>
        </div>
        <MetricsTable rows={[...noise, ...thick.slice(1), ...inu.slice(1)]} />
      </section>

      <section className="finding-section" aria-labelledby="lim-title">
        <div className="prose">
          <h2 id="lim-title">Limitations</h2>
          <p>These results describe image quality in one simulated normal brain. They say nothing about Alzheimer's disease or any person; the Alzheimer's background is in <a href={href('about')}>About &amp; Methods</a>.</p>
        </div>
        <ul className="limits">
          <li>One simulated brain is not a population, and the noise levels are repeated conditions of the same model, not independent subjects.</li>
          <li>There is no significance test and no clinical claim of any kind.</li>
          <li>The metrics depend on intensity scaling, Brain Mask definition and alignment; all three were fixed before the analysis ran.</li>
          <li>Simulated noise and non-uniformity approximate real scanner effects under BrainWeb's conditions; they are not every artifact a real scanner makes.</li>
        </ul>
      </section>
    </>
  )
}
