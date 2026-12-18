import { useRoute } from './lib/router'

/** Placeholder until Task 8 builds the shell; proves routing and tokens wire up. */
export function App() {
  const route = useRoute()
  return <main data-route={route}><h1>NeuroLens</h1></main>
}
