const TERMS = 'https://github.com/AarushGhadia/neurolens/blob/main/DATA_TERMS.md'

export function CitationFooter() {
  return (
    <footer className="citations">
      <p>
        Simulated normal-brain MRI from <a href="https://brainweb.bic.mni.mcgill.ca/">BrainWeb</a>, McConnell Brain
        Imaging Centre, McGill University. Every image is simulated and no patients were scanned. NeuroLens is not
        affiliated with or endorsed by McGill or UNC.
      </p>
      <p>
        Cocosco et al., <i>NeuroImage</i> 1997 · Kwan, Evans &amp; Pike, <i>IEEE TMI</i> 1999 · Kwan, Evans &amp; Pike,
        VBC 1996 · Collins et al., <i>IEEE TMI</i> 1998 · Aubert-Broche et al., <i>IEEE TMI</i> 2006.{' '}
        <a href={TERMS}>Full citations and data terms</a>
      </p>
      <p>
        Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the
        methods and results. <a href="https://github.com/AarushGhadia/neurolens">Source code</a>
      </p>
    </footer>
  )
}
