import { expect, test } from '@playwright/test'

test('all six BrainWeb citations render in full', async ({ page }) => {
  await page.goto('#/about')
  const refs = page.locator('#cite-list li')
  await expect(refs).toHaveCount(6)
  for (const t of ['BrainWeb: Simulated Brain Database', 'Online Interface to a 3D MRI Simulated Brain Database',
    'MRI simulation-based evaluation', 'An Extensible MRI Simulator', 'Realistic Digital Brain Phantom', 'Twenty New Digital Brain Phantoms']) {
    await expect(page.locator('#cite-list')).toContainText(t)
  }
})

test('the authorship line renders exactly', async ({ page }) => {
  await page.goto('#/about')
  await expect(page.locator('main')).toContainText(
    'Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results.')
})

test('the CNR and NRMSE formulas are present as text', async ({ page }) => {
  await page.goto('#/about')
  await expect(page.locator('main')).toContainText('CNR = |mean_GM − mean_WM| / sqrt((var_GM + var_WM) / 2)')
  await expect(page.locator('main')).toContainText('NRMSE = RMSE / (P99 − P1)')
})

test('the source and data-terms links resolve', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop', 'one live check is enough')
  await page.goto('#/about')
  for (const name of ['source repository', 'DATA_TERMS.md']) {
    const url = await page.locator('main').getByRole('link', { name, exact: true }).first().getAttribute('href')
    const status = (await request.get(url!)).status()
    test.skip(status === 429, 'GitHub rate-limited this run; existence is also checked with gh api')
    expect(status).toBe(200)
  }
})

test('the contents list jumps to a section', async ({ page }) => {
  // Reduced motion: the jump is instant, so a CPU-starved run cannot leave a smooth scroll unfinished.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('#/about')
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Noise, slice thickness and non-uniformity' }).click()
  await expect(page).toHaveURL(/#\/about$/)
  await expect(page.getByRole('heading', { name: 'Noise, slice thickness and non-uniformity' })).toBeInViewport()
})

test('R7: the atlas outcome is reported from results/atlas_gate.json', async ({ page }) => {
  const gate = JSON.parse((await import('node:fs')).readFileSync('results/atlas_gate.json', 'utf8'))
  await page.goto('#/about')
  const main = page.locator('main')
  if (gate.shipped) {
    await expect(main).toContainText('Approximate region (AAL3 atlas)')
  } else {
    await expect(main).toContainText('attempted, alignment insufficient')
    await expect(main).toContainText(`${(gate.overlap * 100).toFixed(1)}%`)
    await expect(main).toContainText(`${(gate.threshold * 100).toFixed(0)}%`)
  }
})
