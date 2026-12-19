import { lazy, Suspense } from 'react'
import { Shell } from './components/Shell'
import { useRoute, type Route } from './lib/router'
import './styles/shell.css'
import './styles/explore.css'
import './styles/quality.css'
import './styles/findings.css'
import './styles/about.css'
import './styles/report.css'

// Each page is its own chunk, so Findings and About never download the viewer (NiiVue).
const PAGES: Record<Route, ReturnType<typeof lazy>> = {
  explore: lazy(() => import('./pages/ExplorePage')),
  quality: lazy(() => import('./pages/QualityPage')),
  findings: lazy(() => import('./pages/FindingsPage')),
  about: lazy(() => import('./pages/AboutPage')),
  report: lazy(() => import('./pages/ReportPage')),
}

export function App() {
  const route = useRoute()
  const Page = PAGES[route]
  return (
    <Shell route={route}>
      <Suspense fallback={<p className="status" role="status">Loading…</p>}>
        <Page />
      </Suspense>
    </Shell>
  )
}
