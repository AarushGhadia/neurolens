import { useSyncExternalStore } from 'react'

export type Route = 'explore' | 'quality' | 'findings' | 'about' | 'report'
export const ROUTES: Route[] = ['explore', 'quality', 'findings', 'about', 'report']

export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  return (ROUTES as string[]).includes(name) ? (name as Route) : 'explore'
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, () => parseRoute(window.location.hash), () => 'explore')
}

export const href = (r: Route) => `#/${r}`
