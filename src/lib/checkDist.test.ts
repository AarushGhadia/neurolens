// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** A minimal fake build: an entry, the three reading pages, and one display file. */
function fakeDist(pages: Record<string, string>): string {
  const dist = mkdtempSync(join(tmpdir(), 'nl-dist-'))
  mkdirSync(join(dist, 'assets'))
  mkdirSync(join(dist, 'data'))
  writeFileSync(join(dist, 'index.html'), '<script type="module" src="/neurolens/assets/index-a.js"></script>')
  writeFileSync(join(dist, 'assets', 'index-a.js'), 'console.log(1)')
  writeFileSync(join(dist, 'assets', 'MriViewer-x.js'), 'export const niivue = 1')
  for (const [name, src] of Object.entries(pages)) writeFileSync(join(dist, 'assets', name), src)
  writeFileSync(join(dist, 'data', 'scan.nii.gz'), 'x')
  return dist
}

const run = (dist: string) => spawnSync('node', ['scripts/check_dist.mjs', dist], { encoding: 'utf8' })
const clean = { 'FindingsPage-f.js': 'export default 1', 'AboutPage-a.js': 'export default 1', 'ReportPage-r.js': 'export default 1' }

describe('check_dist.mjs', () => {
  it('passes a build whose reading pages stay small and NiiVue-free', () => {
    const r = run(fakeDist(clean))
    expect(r.stderr).toBe('')
    expect(r.status).toBe(0)
  })

  it('fails when About & Methods pulls in the viewer', () => {
    const r = run(fakeDist({ ...clean, 'AboutPage-a.js': 'import{niivue}from"./MriViewer-x.js";export default niivue' }))
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/About.*NiiVue/)
  })

  it('fails when the printable report pulls in the viewer', () => {
    const r = run(fakeDist({ ...clean, 'ReportPage-r.js': 'import"./MriViewer-x.js";export default 1' }))
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/Report.*NiiVue/)
  })
})
