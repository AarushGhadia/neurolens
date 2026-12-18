/* 16px outline icons for the rail, drawn for NeuroLens. */
const P = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false }

/** Three planes: a slice stack. */
export const ExploreIcon = () => (
  <svg {...P}><rect x="2" y="2" width="12" height="12" rx="1.5" /><path d="M8 2v12M2 8h12" /></svg>
)
/** Two views side by side. */
export const QualityIcon = () => (
  <svg {...P}><rect x="1.5" y="3" width="5.5" height="10" rx="1" /><rect x="9" y="3" width="5.5" height="10" rx="1" /></svg>
)
/** A falling series of bars: quality dropping as noise rises. */
export const FindingsIcon = () => (
  <svg {...P}><path d="M2.5 14V4M6.5 14V7M10.5 14V9.5M14 14v-2.5" /></svg>
)
/** An open method book. */
export const AboutIcon = () => (
  <svg {...P}><path d="M8 4.2C6.6 3 4.4 2.8 2 3.2v9.6c2.4-.4 4.6-.2 6 1 1.4-1.2 3.6-1.4 6-1V3.2c-2.4-.4-4.6-.2-6 1zM8 4.2v9.6" /></svg>
)
