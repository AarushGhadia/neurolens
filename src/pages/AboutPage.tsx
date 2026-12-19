import type { MouseEvent } from 'react'
import aboutSource from '../content/about.md?raw'
import atlasGate from '../../results/atlas_gate.json'
import { PageHeader } from '../components/Shell'
import { AUTHORSHIP, CITATIONS } from '../content/credits'
import { headings, renderMarkdown } from '../lib/markdown'
import { href } from '../lib/router'


// Figures in the text come from results files, never typed in (R7 outcome: results/atlas_gate.json).
const about = aboutSource
  .replaceAll('{{atlas_overlap}}', atlasGate.overlap === null ? 'an unmeasured share' : `${(atlasGate.overlap * 100).toFixed(1)}%`)
  .replaceAll('{{atlas_threshold}}', `${(atlasGate.threshold * 100).toFixed(0)}%`)
const sections = headings(about)
const body = renderMarkdown(about)

export default function AboutPage() {
  const jump = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    const el = document.getElementById(id)
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    el?.focus({ preventScroll: true })
  }
  return (
    <>
      <PageHeader title="About & Methods" status="How the images are made, what is measured, and where it all comes from" />
      <div className="about">
        <nav className="toc" aria-label="On this page">
          <ol>
            {sections.map((s) => <li key={s.id}><a href={href('about')} onClick={jump(s.id)}>{s.text}</a></li>)}
          </ol>
        </nav>
        <article className="prose article">{body}</article>
        <aside className="credits">
          <section className="panel">
            <h2 className="panel-title">Who made this</h2>
            <p className="authorship">{AUTHORSHIP}</p>
            <p className="panel-note">Aarush Ghadia, Grade 10, Green Hope High School. Not affiliated with or endorsed by McGill University, the MNI or UNC.</p>
          </section>
          <section className="panel">
            <h2 className="panel-title">Data and citations</h2>
            <p className="panel-note">BrainWeb's maintainers allowed NeuroLens to host converted copies on the condition that these works are cited.</p>
            <ol id="cite-list" className="cite-list">{CITATIONS.map((c, i) => <li key={i}>{c}</li>)}</ol>
            <p className="panel-note">See the results on <a href={href('findings')}>Findings</a>.</p>
          </section>
        </aside>
      </div>
    </>
  )
}
