import type { ReactNode } from 'react'

export type Tissue = 'gm' | 'wm' | 'csf'
export interface TissueSettings { gm: boolean; wm: boolean; csf: boolean; opacity: number }

export const TISSUES: { key: Tissue; name: string; role: string }[] = [
  { key: 'gm', name: 'Gray matter', role: 'Nerve cell bodies; the outer cortex where most processing happens.' },
  { key: 'wm', name: 'White matter', role: 'Insulated nerve fibres that carry signals between regions.' },
  { key: 'csf', name: 'Cerebrospinal fluid', role: 'Clear fluid that cushions the brain and fills the ventricles.' },
]

interface Props {
  value: TissueSettings
  onChange: (v: TissueSettings) => void
  /** Why a Tissue Map cannot be drawn on this Scan, per tissue (FR-204). */
  problems: Partial<Record<Tissue, string>>
  drawn: number
  children?: ReactNode
}

/** FR-201–204: one switch per BrainWeb Fuzzy Tissue Map, a shared opacity, and the refusal when grids differ. */
export function TissueControls({ value, onChange, problems, drawn, children }: Props) {
  return (
    <section className="panel" aria-labelledby="tissue-title">
      <h2 className="panel-title" id="tissue-title">Tissue Maps</h2>
      <p className="panel-note">BrainWeb's ground-truth maps of where each tissue is. Voxels with at least 5% of a tissue are coloured.</p>
      <ul className="tissue-list">
        {TISSUES.map((t) => (
          <li key={t.key}>
            <label className="check">
              <input type="checkbox" checked={value[t.key]} onChange={(e) => onChange({ ...value, [t.key]: e.target.checked })} />
              <span className={`swatch swatch-${t.key}`} aria-hidden="true" />
              <span>{t.name}</span>
            </label>
            <p className="tissue-role">{t.role}</p>
            {value[t.key] && problems[t.key] && (
              <p className="inline-error" role="alert">Tissue Map does not line up with this Scan ({problems[t.key]}), so it is not drawn.</p>
            )}
          </li>
        ))}
      </ul>
      <label className="range">
        <span>Overlay opacity</span>
        <input type="range" min={0.1} max={1} step={0.05} value={value.opacity} disabled={drawn === 0}
          aria-label="Overlay opacity" onChange={(e) => onChange({ ...value, opacity: Number(e.target.value) })} />
        <output className="fig">{Math.round(value.opacity * 100)}%</output>
      </label>
      {children}
    </section>
  )
}
