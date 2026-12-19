import { lazy, Suspense } from 'react'
import { PageBoundary } from './components/PageBoundary'
import { Shell } from './components/Shell'
import { BASELINE_ID, loadWebManifest, warmScan } from './lib/manifest'
import { parseRoute, useRoute, type Route } from './lib/router'
import { hasWebGL2 } from './lib/webgl'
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

// A visit that opens on Explore Brain starts its three big downloads now, side by side, before the first render:
// the viewer's code, the manifest and the Baseline Scan (NFR: Baseline drawn within 3 s at 20 Mbps).
// A browser without WebGL2 cannot draw them, so it skips both downloads.
if (typeof location !== 'undefined' && parseRoute(location.hash) === 'explore' && hasWebGL2()) {
  void import('./components/MriViewer').catch(() => {})
  loadWebManifest().then((all) => { const b = all.find((a) => a.id === BASELINE_ID); if (b) warmScan(b) }, () => {})
}

export function App() {
  const route = useRoute()
  const Page = PAGES[route]
  return (
    <Shell route={route}>
      <PageBoundary key={route}>
        <Suspense fallback={<p className="status" role="status">Loading…</p>}>
          <Page />
        </Suspense>
      </PageBoundary>
    </Shell>
  )
}
