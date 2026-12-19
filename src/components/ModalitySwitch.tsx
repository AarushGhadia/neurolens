export type Modality = 'T1' | 'T2' | 'PD'

export const MODALITIES: { key: Modality; name: string; note: string }[] = [
  { key: 'T1', name: 'T1-weighted', note: 'White matter is brightest, gray matter is gray and fluid is dark. It shows anatomy clearly, so every measurement in NeuroLens is made on T1.' },
  { key: 'T2', name: 'T2-weighted', note: 'Fluid is brightest and white matter is darker than gray matter, roughly the reverse of T1. Fluid-filled spaces such as the ventricles stand out.' },
  { key: 'PD', name: 'Proton density', note: 'Brightness follows how much hydrogen each tissue holds, so the tissues differ less than on T1 or T2. Gray matter is slightly brighter than white matter.' },
]

/** FR-108: T1, T2 or PD for the same Anatomical Model, with what each weighting shows. */
export function ModalitySwitch({ value, available, onChange }: { value: Modality; available: Modality[]; onChange: (m: Modality) => void }) {
  const current = MODALITIES.find((m) => m.key === value)!
  return (
    <section className="panel" aria-labelledby="weighting-title">
      <h2 className="panel-title" id="weighting-title">Weighting</h2>
      <div className="plane-tabs weighting-tabs" role="radiogroup" aria-labelledby="weighting-title" aria-label="Weighting">
        {MODALITIES.map((m) => (
          <label key={m.key} className="tab" title={available.includes(m.key) ? m.name : 'Not downloaded in this build'}>
            <input type="radio" name="modality" value={m.key} checked={value === m.key} disabled={!available.includes(m.key)}
              onChange={() => onChange(m.key)} aria-label={m.name} />
            <span>{m.key}</span>
          </label>
        ))}
      </div>
      <p className="panel-note" data-modality-note aria-live="polite"><b>{current.name}.</b> {current.note}</p>
    </section>
  )
}
