import type { ReactNode } from 'react'
import { href, type Route } from '../lib/router'
import { CitationFooter } from './CitationFooter'
import { AboutIcon, ExploreIcon, FindingsIcon, QualityIcon } from './icons'
import { ProductMark } from './ProductMark'

const NAV: { route: Route; label: string; short: string; Icon: () => ReactNode }[] = [
  { route: 'explore', label: 'Explore Brain', short: 'Explore', Icon: ExploreIcon },
  { route: 'quality', label: 'Quality Lab', short: 'Quality', Icon: QualityIcon },
  { route: 'findings', label: 'Findings', short: 'Findings', Icon: FindingsIcon },
  { route: 'about', label: 'About & Methods', short: 'About', Icon: AboutIcon },
]

export function Shell({ route, children }: { route: Route; children: ReactNode }) {
  return (
    <div className="shell">
      {/* The hash holds the route, so "#main" would change pages: move focus here instead of following the link. */}
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <nav className="rail" aria-label="Main">
        <a className="rail-mark" href={href('explore')} aria-label="NeuroLens home"><ProductMark /></a>
        <ul>
          {NAV.map(({ route: r, label, short, Icon }) => (
            <li key={r}>
              <a href={href(r)} aria-label={label} title={label} aria-current={r === route ? 'page' : undefined}>
                <Icon />
                <span className="rail-label" aria-hidden="true">{short}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="canvas">
        <main id="main" tabIndex={-1}>{children}</main>
        <CitationFooter />
      </div>
    </div>
  )
}

/** The page header: title, the simulated-data status line (NFR-05) and optional actions on the right. */
export function PageHeader({ title, status, actions }: { title: string; status?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        <p className="status">{status ?? 'Simulated normal-brain MRI · BrainWeb Standard Model'}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}
