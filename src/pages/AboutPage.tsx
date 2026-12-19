import type { MouseEvent } from 'react'
import about from '../content/about.md?raw'
import { PageHeader } from '../components/Shell'
import { headings, renderMarkdown } from '../lib/markdown'
import { href } from '../lib/router'

const CITATIONS = [
  <>BrainWeb: Simulated Brain Database. <a href="https://brainweb.bic.mni.mcgill.ca/">brainweb.bic.mni.mcgill.ca</a></>,
  <>C.A. Cocosco, V. Kollokian, R.K.-S. Kwan, A.C. Evans. "BrainWeb: Online Interface to a 3D MRI Simulated Brain Database." <i>NeuroImage</i> 5(4), part 2/4, S425, 1997.</>,
  <>R.K.-S. Kwan, A.C. Evans, G.B. Pike. "MRI simulation-based evaluation of image-processing and classification methods." <i>IEEE Transactions on Medical Imaging</i> 18(11):1085–1097, 1999.</>,
  <>R.K.-S. Kwan, A.C. Evans, G.B. Pike. "An Extensible MRI Simulator for Post-Processing Evaluation." <i>Visualization in Biomedical Computing</i>, LNCS 1131, Springer, 1996, pp. 135–140.</>,
  <>D.L. Collins, A.P. Zijdenbos, V. Kollokian, J.G. Sled, N.J. Kabani, C.J. Holmes, A.C. Evans. "Design and Construction of a Realistic Digital Brain Phantom." <i>IEEE Transactions on Medical Imaging</i> 17(3):463–468, 1998.</>,
  <>B. Aubert-Broche, M. Griffin, G.B. Pike, A.C. Evans, D.L. Collins. "Twenty New Digital Brain Phantoms for Creation of Validation Image Data Bases." <i>IEEE Transactions on Medical Imaging</i> 25(11):1410–1416, 2006.</>,
]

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
            <p className="authorship">Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results.</p>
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
