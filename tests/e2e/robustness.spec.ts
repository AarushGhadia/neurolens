import { expect, test, type Page } from '@playwright/test'
import { pixelVariance, trackErrors } from './helpers'

// Final-review findings: the last good Scan stays visible, context loss and chunk failures recover,
// and a late Browser Approximation never replaces a later Scan choice.
const viewer = (page: Page) => page.locator('[data-viewer]')
const ready = (page: Page) => expect(viewer(page)).toHaveAttribute('data-state', 'ready', { timeout: 30_000 })
const T2 = '**/data/t2_s01_n00_i00.*.nii.gz'

test('Review Focus 2: while a new Scan loads or fails, the drawn Scan stays visible and Retry reloads in place', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('#/explore')
  await ready(page)
  let fail = true
  await page.route(T2, async (route) => {
    await new Promise((r) => setTimeout(r, 1200))
    return fail ? route.abort() : route.continue()
  })
  await page.getByRole('radiogroup', { name: 'Weighting' }).getByText('T2', { exact: true }).click()

  // Loading: a small status, not a black sheet over the whole stage.
  const stage = await page.locator('.viewer-stage').boundingBox()
  const status = page.locator('.viewer-stage [role="status"]')
  await expect(status).toBeVisible()
  expect((await status.boundingBox())!.height).toBeLessThan(stage!.height / 4)

  // Failed: an inline strip with Retry; the T1 Scan is still drawn and unobscured.
  const alert = page.locator('.viewer-stage [role="alert"]')
  await expect(alert).toBeVisible({ timeout: 30_000 })
  expect((await alert.boundingBox())!.height).toBeLessThan(stage!.height / 4)
  expect(await pixelVariance(viewer(page).locator('canvas'))).toBeGreaterThan(200)

  // Retry reloads on the same viewer: the T1 Scan is never cleared while T2 loads.
  fail = false
  await alert.getByRole('button', { name: 'Retry' }).click()
  await expect(viewer(page)).toHaveAttribute('data-loaded', /t2_s01_n00_i00/, { timeout: 30_000 })
  await ready(page)
  expect(await viewer(page).getAttribute('data-mounts')).toBe('1')
  expect(errors).toEqual([])
})

test('a lost graphics context shows Retry, and Retry draws the Scan again', async ({ page }) => {
  await page.goto('#/explore')
  await ready(page)
  await viewer(page).locator('canvas').evaluate((c: HTMLCanvasElement) =>
    (c.getContext('webgl2') as WebGL2RenderingContext).getExtension('WEBGL_lose_context')!.loseContext())
  const alert = page.locator('.viewer-stage [role="alert"]')
  await expect(alert).toContainText(/graphics/i, { timeout: 10_000 })
  await alert.getByRole('button', { name: 'Retry' }).click()
  await ready(page)
  expect(await pixelVariance(viewer(page).locator('canvas'))).toBeGreaterThan(10)
})

test('a page whose code fails to download shows an inline error; navigation stays and Retry recovers', async ({ page }) => {
  await page.route('**/assets/FindingsPage-*.js', (r) => r.abort())
  await page.goto('#/findings')
  await expect(page.getByRole('alert')).toContainText(/could not load/i, { timeout: 15_000 })
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await page.unroute('**/assets/FindingsPage-*.js')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Findings', { timeout: 15_000 })
})

test('Review Focus 1: a Browser Approximation finished after a later Scan choice is dropped', async ({ page, isMobile }) => {
  test.skip(isMobile, 'two panes on desktop')
  await page.goto('#/quality')
  const comparison = page.locator('[data-pane="comparison"] [data-viewer]')
  await expect(comparison).toHaveAttribute('data-state', 'ready', { timeout: 30_000 })
  // Hold the worker's Tissue Map download so the Scan choice lands while the approximation is being made.
  await page.context().route('**/data/tissue_wm.*.nii.gz', async (route) => {
    await new Promise((r) => setTimeout(r, 2500))
    await route.continue()
  })
  await page.getByRole('button', { name: 'Show approximation' }).click()
  await expect(page.getByRole('button', { name: 'Making it…' })).toBeVisible()
  await page.locator('[data-option="t1_s01_n05_i00"]').click()
  await expect(comparison).toHaveAttribute('data-loaded', /t1_s01_n05_i00/, { timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Show approximation' })).toBeEnabled({ timeout: 30_000 })
  await page.waitForTimeout(500)
  await expect(comparison).toHaveAttribute('data-loaded', /t1_s01_n05_i00/)
  await expect(page.locator('[data-pane="comparison"]')).not.toContainText('Browser Approximation')
})

test('the overlay legend names the Tissue Maps drawn on a subject model', async ({ page }) => {
  await page.goto('#/explore')
  await ready(page)
  await page.getByRole('radiogroup', { name: 'Anatomical Model' }).getByText('Subject 04', { exact: true }).click()
  await expect(viewer(page)).toHaveAttribute('data-loaded', /subj04_t1/, { timeout: 60_000 })
  await page.getByRole('checkbox', { name: 'Gray matter' }).check()
  await expect(viewer(page)).toHaveAttribute('data-overlays', '1', { timeout: 60_000 })
  await expect(page.locator('[data-legend]')).toContainText('Gray matter')
})

test('Noise Ladder: a failed list of pictures offers Retry, and Retry fills the ladder', async ({ page }) => {
  let failed = false
  await page.route('**/data/ladder.json', (r) => { if (!failed) { failed = true; return r.abort() } return r.fallback() })
  await page.goto('#/findings')
  const ladder = page.getByRole('region', { name: 'Noise Ladder' })
  await expect(ladder.getByRole('alert')).toBeVisible()
  await ladder.getByRole('button', { name: 'Retry' }).click()
  await expect(ladder.locator('img')).toHaveCount(6)
  await expect(ladder.getByRole('alert')).toHaveCount(0)
})

test('Noise Ladder: pictures that fail to load offer Retry, and Retry draws them', async ({ page }) => {
  const failedOnce = new Set<string>()
  await page.route('**/data/ladder/*.png*', (r) => {
    const u = new URL(r.request().url()).pathname
    if (!failedOnce.has(u)) { failedOnce.add(u); return r.abort() }
    return r.fallback()
  })
  await page.goto('#/findings')
  const ladder = page.getByRole('region', { name: 'Noise Ladder' })
  await expect(ladder.getByRole('alert')).toBeVisible()
  await ladder.getByRole('button', { name: 'Retry' }).click()
  await expect(ladder.getByRole('alert')).toHaveCount(0)
  await expect.poll(() => ladder.locator('img').evaluateAll((imgs) => imgs.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length)).toBe(6)
})
