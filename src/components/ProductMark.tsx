/** The NeuroLens mark: a head outline cut by the viewer's crosshair, the point where three planes meet. */
export function ProductMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <ellipse cx="12" cy="12.5" rx="8.5" ry="9.5" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
      <path d="M14.5 2.5v20M2.5 10h19" stroke="var(--accent)" strokeWidth="1.2" />
      <circle cx="14.5" cy="10" r="2" fill="var(--accent)" />
    </svg>
  )
}
