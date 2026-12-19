import { expect, test, type Page } from '@playwright/test'
import { patchManifest } from './helpers'

const pane = (page: Page, which: 'baseline' | 'comparison') => page.locator(`[data-pane="${which}"]`)
const choose = (page: Page, id: string) => page.locator(`[data-option="${id}"]`).click()
const loaded = (page: Page, which: 'baseline' | 'comparison', id: string | RegExp) =>
  expect(pane(page, which).locator('[data-viewer]')).toHaveAttribute('data-loaded', typeof id === 'string' ? new RegExp(id) : id, { timeout: 30_000 })

test.describe('desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'two panes on desktop')

  test('AC-08: choosing 5% noise loads it and marks noise as the changed condition', async ({ page }) => {
    await page.goto('#/quality')
    await choose(page, 't1_s01_n05_i00')
    await loaded(page, 'comparison', 't1_s01_n05_i00')
    await expect(pane(page, 'comparison').locator('[data-settings]')).toHaveText('T1 · 1 mm · noise 5% · INU 0%')
    await expect(pane(page, 'comparison').locator('[data-changed]')).toHaveText('noise 5%')
  })

  test('AC-09: the 3 mm Scan follows the Baseline in world mm', async ({ page }) => {
    await page.goto('#/quality')
    await choose(page, 't1_s03_n00_i00')
    await loaded(page, 'comparison', 't1_s03_n00_i00')
    await loaded(page, 'baseline', 't1_s01_n00_i00')
    await page.getByLabel('Axial slice (z, mm)').fill('12')
    await expect(pane(page, 'baseline').locator('[data-coord="z"]')).toHaveText('12.0')
    await expect(pane(page, 'comparison').locator('[data-coord="z"]')).toHaveText('12.0')
    await expect(pane(page, 'comparison')).toContainText('3.00 mm')
  })

  test('AC-07: the Baseline compared with itself has NRMSE 0.000', async ({ page }) => {
    await page.goto('#/quality')
    await choose(page, 't1_s01_n00_i00')
    await expect(page.locator('[data-metric="nrmse"]')).toHaveText('0.000')
  })

  test('Review Focus 1: a slow earlier choice never replaces a later one', async ({ page }) => {
    let slowDone!: () => void
    const slowFinished = new Promise<void>((r) => { slowDone = r })
    await page.route('**/data/t1_s01_n03_i00.*.nii.gz', async (route) => {
      await new Promise((r) => setTimeout(r, 2500))
      await route.continue()
      slowDone()
    })
    await page.goto('#/quality')
    await loaded(page, 'comparison', /t1_s01_n09_i00/)
    const slowStarted = page.waitForRequest(/t1_s01_n03_i00\..*\.nii\.gz/)
    await choose(page, 't1_s01_n03_i00')
    await slowStarted                                   // the slow 3% download really is under way
    await choose(page, 't1_s01_n05_i00')
    await loaded(page, 'comparison', 't1_s01_n05_i00')
    await slowFinished                                  // ...and has now arrived, after the later choice
    await page.waitForTimeout(500)                      // time for any stale result to be drawn
    const viewer = pane(page, 'comparison').locator('[data-viewer]')
    await expect(viewer).toHaveAttribute('data-state', 'ready')
    await expect(viewer).toHaveAttribute('data-loaded', /t1_s01_n05_i00/)
    await expect(viewer).not.toHaveAttribute('data-loaded', /t1_s01_n03_i00/)
    await expect(pane(page, 'comparison').locator('[data-settings]')).toContainText('noise 5%')
    await expect(page.locator('[data-option="t1_s01_n05_i00"] input')).toBeChecked()
  })

  test('Reset returns to the default comparison, the axial plane and the centre slice', async ({ page }) => {
    await page.goto('#/quality')
    await loaded(page, 'baseline', 't1_s01_n00_i00')
    await choose(page, 't1_s03_n00_i00')
    await page.locator('.plane-tabs').getByText('Coronal', { exact: true }).click()
    await page.getByLabel('Coronal slice (y, mm)').fill('40')
    await expect(pane(page, 'baseline').locator('[data-coord="y"]')).toHaveText('40.0')
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(page.locator('[data-option="t1_s01_n09_i00"] input')).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Axial' })).toBeChecked()
    await expect(pane(page, 'baseline').locator('[data-coord="z"]')).toHaveText('18.0')
    await expect(pane(page, 'baseline').locator('[data-coord="y"]')).toHaveText('\u221218.0')
  })
})

test('AC-11: a Comparison Scan missing from this build is disabled and says so', async ({ page }) => {
  await patchManifest(page, 't1_s01_n07_i00', null)
  await page.goto('#/quality')
  const entry = page.locator('[data-option="t1_s01_n07_i00"]')
  await expect(entry).toContainText('Not downloaded')
  await expect(entry.locator('input')).toBeDisabled()
})

test('the Noise Ladder shows every noise level with its CNR', async ({ page }) => {
  await page.goto('#/quality')
  const ladder = page.getByRole('region', { name: 'Noise Ladder' })
  await expect(ladder.locator('img')).toHaveCount(6)
  await expect(ladder).toContainText('12.1')
  await expect(ladder).toContainText('2.8')
})

test('Review Focus 3: a phone draws only one canvas and toggles between Scans', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only')
  await page.goto('#/quality')
  await loaded(page, 'baseline', 't1_s01_n00_i00')
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.getByText('Comparison', { exact: true }).click()
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-loaded', /t1_s01_n09_i00/, { timeout: 30_000 })
  await expect(page.locator('canvas')).toHaveCount(1)
})
