import { labelScheme, modelName } from '../lib/labels'

/** P2: the Standard Model or one of BrainWeb's 20-subject normal models (subjects 04, 05, 06, 18). */
export function ModelSwitch({ value, models, onChange }: { value: string; models: string[]; onChange: (m: string) => void }) {
  return (
    <section className="panel" aria-labelledby="model-title">
      <h2 className="panel-title" id="model-title">Anatomical Model</h2>
      <div className="chips" role="radiogroup" aria-labelledby="model-title" aria-label="Anatomical Model">
        {models.map((m) => (
          <label key={m} className="tab chip">
            <input type="radio" name="model" value={m} checked={value === m} onChange={() => onChange(m)} />
            <span>{modelName(m)}</span>
          </label>
        ))}
      </div>
      {value === 'standard' ? (
        <p className="panel-note">The digital brain every experiment in NeuroLens uses (Collins et al. 1998).</p>
      ) : (
        <p className="panel-note" data-model-note>
          <b>Experiments use the Standard Model only.</b> This is one of BrainWeb's 20 normal anatomical models
          (B. Aubert-Broche et al., <i>IEEE Transactions on Medical Imaging</i> 25(11):1410–1416, 2006), shown to explore,
          never measured.
        </p>
      )}
    </section>
  )
}

/** The model's Discrete Tissue Map label scheme: each model has its own (GLOSSARY: Tissue Map). */
export function LabelScheme({ model, panel = false }: { model: string; panel?: boolean }) {
  const labels = Object.entries(labelScheme(model)).filter(([k]) => k !== '0')
  if (panel) return (
    <section className="panel labels" data-labels aria-labelledby="labels-title">
      <h2 className="panel-title" id="labels-title">Tissue labels in {modelName(model)}</h2>
      <p className="panel-note">The {labels.length} tissues of this model's Discrete Tissue Map. Tissue volumes are reported for the Standard Model, which every experiment uses.</p>
      <ol>
        {labels.map(([k, name]) => <li key={k} value={Number(k)}>{name}</li>)}
      </ol>
    </section>
  )
  return (
    <details className="labels" data-labels>
      <summary>Tissue labels in this model ({labels.length})</summary>
      <ol>
        {labels.map(([k, name]) => <li key={k} value={Number(k)}>{name}</li>)}
      </ol>
    </details>
  )
}
