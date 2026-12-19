/**
 * Discrete Tissue Map label schemes. Each Anatomical Model has its own (GLOSSARY: Tissue Map).
 * Standard Model: BrainWeb's normal phantom (Collins et al. 1998). Subjects: the 20 normal models (Aubert-Broche et al. 2006).
 */
const STANDARD: Record<number, string> = {
  0: 'Background', 1: 'CSF', 2: 'Gray matter', 3: 'White matter', 4: 'Fat', 5: 'Muscle/skin',
  6: 'Skin', 7: 'Skull', 8: 'Glial matter', 9: 'Connective tissue',
}

const SUBJECT: Record<number, string> = {
  0: 'Background', 1: 'CSF', 2: 'Gray matter', 3: 'White matter', 4: 'Fat', 5: 'Muscle', 6: 'Muscle/skin',
  7: 'Skull', 8: 'Vessels', 9: 'Around fat', 10: 'Dura mater', 11: 'Bone marrow',
}

export function labelScheme(model: string): Record<number, string> {
  return model === 'standard' ? STANDARD : SUBJECT
}

export function modelName(model: string): string {
  const m = /^subject(\d+)$/.exec(model)
  return m ? `Subject ${m[1]}` : 'Standard Model'
}
