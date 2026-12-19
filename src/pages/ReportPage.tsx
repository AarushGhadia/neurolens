import { BarChart } from '../components/charts/BarChart'
import { MetricsTable } from '../components/MetricsTable'
import { NoiseLadder } from '../components/NoiseLadder'
import { PageHeader } from '../components/Shell'
import { AUTHORSHIP, CITATIONS } from '../content/credits'
import { LIMITATIONS } from '../content/limitations'
import { change, hypothesisOutcomes, pureVolumeMl, series } from '../lib/findings'
import { fmtNum } from '../lib/format'
import { formatMetric, metrics } from '../lib/metrics'

const noise = series(metrics, 'noise')
const thick = series(metrics, 'thickness')
const inu = series(metrics, 'inu')
const outcomes = hypothesisOutcomes(metrics)
const first = noise[0], last = noise[noise.length - 1]
const thin = thick[0], thickest = thick[thick.length - 1]
const inu0 = inu[0], inu20 = inu[inu.length - 1]
const pure = (r: (typeof thick)[number]) => {
  const g = pureVolumeMl(r, 'gm'), w = pureVolumeMl(r, 'wm')
  return g === null || w === null ? null : g + w
}
const verdict = (v: boolean | null) => (v === null ? 'not decided' : v ? 'supported by these numbers' : 'not supported by these numbers')
const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

/** FR-408: everything on Findings that a reader needs on paper, laid out for A4 and US Letter. */
export default function ReportPage() {
  return (
    <div className="report">
      <PageHeader title="NeuroLens: MRI quality report"
        status={`How scan settings change brain MRI quality · BrainWeb Standard Model · Aarush Ghadia, Grade 10, Green Hope High School · ${today}`}
        actions={<button type="button" className="btn" onClick={() => window.print()}>Print or save as PDF</button>} />
      <p className="finding">
        Gray–white contrast-to-noise ratio {change(first.cnr!, last.cnr!)} from {formatMetric(first.cnr, 1)} at {first.noise_pct}% noise to {formatMetric(last.cnr, 1)} at {last.noise_pct}%, in one simulated normal brain.
      </p>

      <div className="report-pair">
      <section className="report-section" aria-labelledby="r-q">
        <h2 id="r-q">Question and predictions</h2>
        <p>How do simulated MRI noise, slice thickness and intensity non-uniformity change how well gray and white matter can be told apart, compared with a clean Baseline Scan? The predictions were committed before any real data was analysed and are judged only by direction.</p>
        <ol className="report-list">
          <li><b>H1, noise:</b> CNR falls and NRMSE rises from {first.noise_pct}% to {last.noise_pct}% noise. Outcome: {verdict(outcomes.H1.supported)}.</li>
          <li><b>H2, thickness:</b> fewer voxels stay at least 90% one tissue as slices get thicker. Outcome: {verdict(outcomes.H2.supported)}.</li>
          <li><b>H3, non-uniformity:</b> {inu20.inu_pct}% INU lowers CNR compared with the Baseline. Outcome: {verdict(outcomes.H3.supported)}.</li>
        </ol>
      </section>

      <section className="report-section" aria-labelledby="r-m">
        <h2 id="r-m">Method</h2>
        <p>Every Comparison Scan is a BrainWeb simulation of the same Standard Model that differs from the Baseline Scan (T1-weighted, 1 mm, no noise, no non-uniformity) in exactly one Imaging Condition. CNR uses only voxels that BrainWeb's Fuzzy Tissue Maps mark as at least 90% gray or white matter, at the Scan's own slice thickness. NRMSE is measured inside the Brain Mask against the Baseline and is not applicable to thicker slices, which would need resampling.</p>
        <pre><code>{'CNR = |mean_GM − mean_WM| / sqrt((var_GM + var_WM) / 2)\nNRMSE = RMSE / (P99 − P1)   (P1, P99 of the Baseline inside the Brain Mask)'}</code></pre>
      </section>
      </div>

      <section className="report-section" aria-labelledby="r-n">
        <h2 id="r-n">Noise</h2>
        <NoiseLadder />
        <div className="report-charts">
          <BarChart title="CNR by noise level" labels={noise.map((r) => `${r.noise_pct}%`)} values={noise.map((r) => r.cnr)}
            format={(v) => v.toFixed(2)} tickFormat={(v) => v.toFixed(0)} xLabel="Noise (% of white-matter signal)" yLabel="CNR" height={190} />
          <BarChart title="NRMSE by noise level" labels={noise.map((r) => `${r.noise_pct}%`)} values={noise.map((r) => r.nrmse)}
            format={(v) => v.toFixed(3)} tickFormat={(v) => v.toFixed(2)} xLabel="Noise (% of white-matter signal)" yLabel="NRMSE" height={190} />
        </div>
        <p>Slice thickness: from {thin.thickness_mm} mm to {thickest.thickness_mm} mm, CNR {change(thin.cnr!, thickest.cnr!)} from {formatMetric(thin.cnr, 1)} to {formatMetric(thickest.cnr, 1)} and pure gray and white matter {change(pure(thin)!, pure(thickest)!, ['shrank', 'grew', 'stayed the same'])} from {fmtNum(pure(thin), 0)} mL to {fmtNum(pure(thickest), 0)} mL. Intensity non-uniformity: {inu20.inu_pct}% {change(inu0.cnr!, inu20.cnr!, ['lowered', 'raised', 'did not change'])} CNR from {formatMetric(inu0.cnr, 1)} to {formatMetric(inu20.cnr, 1)}.</p>
      </section>

      <section className="report-section" aria-labelledby="r-t">
        <h2 id="r-t">All measurements</h2>
        <MetricsTable rows={[...noise, ...thick.slice(1), ...inu.slice(1)]} />
      </section>

      <div className="report-pair">
      <section className="report-section" aria-labelledby="r-l">
        <h2 id="r-l">Limitations</h2>
        <ul className="report-list">{LIMITATIONS.map((l) => <li key={l}>{l}</li>)}</ul>
        <p>These results describe image quality in one simulated normal brain. They say nothing about Alzheimer's disease or any person.</p>
      </section>

      <section className="report-section" aria-labelledby="r-c">
        <h2 id="r-c">Data and citations</h2>
        <ol id="report-cites" className="cite-list">{CITATIONS.map((c, i) => <li key={i}>{c}</li>)}</ol>
        <p className="authorship">{AUTHORSHIP}</p>
        <p>Source, data terms and reproduction steps: <a href="https://github.com/AarushGhadia/neurolens">github.com/AarushGhadia/neurolens</a></p>
      </section>
      </div>
    </div>
  )
}
