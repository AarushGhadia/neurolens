import { useSyncExternalStore } from 'react'

const QUERY = '(max-width: 720px)'

/** True at phone widths, where viewers show one plane at a time. */
export function usePhone(): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(QUERY); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) },
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
