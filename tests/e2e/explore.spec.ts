import { expect, test } from '@playwright/test'
import { patchManifest, pixelVariance, trackErrors } from './helpers'

const ready = (page: import('@playwright/test').Page) =>
  expect(page.locator('[data-viewer]')).toHaveAttribute('data-state', 'ready', { timeout: 30_000 })

test('AC-01: the Baseline Scan renders and its metadata comes from the file', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('#/explore')
  await ready(page)
  expect(await pixelVariance(page.locator('[data-viewer] canvas'))).toBeGreaterThan(10)
  const meta = page.getByRole('region', { name: 'Scan details' })
  await expect(meta).toContainText('181 × 217 × 181')
  await expect(meta).toContainText('1.00 × 1.00 × 1.00 mm')
  await expect(meta).toContainText('T1')
  expect(errors).toEqual([])
})

test('AC-02: ArrowUp moves the axial slice up by 1.0 mm', async ({ page }) => {
  await page.goto('#/explore')
  await ready(page)
  const z = page.locator('[data-coord="z"]')
  const before = parseFloat((await z.textContent())!.replace('−', '-'))
  await page.locator('[data-viewer]').focus()
  await page.keyboard.press('ArrowUp')
  await expect.poll(async () => parseFloat((await z.textContent())!.replace('−', '-'))).toBeCloseTo(before + 1, 5)
})

test('AC-02: the axial slider moves the crosshair', async ({ page }) => {
  await page.goto('#/explore')
  await ready(page)
  await page.getByLabel('Axial slice (z, mm)').fill('20')
  await expect(page.locator('[data-coord="z"]')).toHaveText('20.0')
})

test('AC-03: contrast changes, then Reset restores the initial window', async ({ page }) => {
  await page.goto('#/explore')
  await ready(page)
  const win = page.locator('[data-testid="window"]')
  const initial = await win.textContent()
  await page.getByLabel('Contrast').fill('200')
  await expect(win).not.toHaveText(initial!)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(win).toHaveText(initial!)
})

test('AC-04: turning on gray matter shows its legend and enables opacity', async ({ page }) => {
  await page.goto('#/explore')
  await ready(page)
  const opacity = page.getByLabel('Overlay opacity')
  await expect(opacity).toBeDisabled()
  await page.getByRole('checkbox', { name: /Gray matter/ }).check()
  await expect(page.locator('[data-legend]')).toContainText('Gray matter')
  await expect(opacity).toBeEnabled()
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-overlays', '1', { timeout: 20_000 })
})

test('AC-10: a Tissue Map on a different grid is refused, not drawn', async ({ page }) => {
  await patchManifest(page, 'tissue_gm', { spacingMm: [2, 2, 2] })
  await page.goto('#/explore')
  await ready(page)
  await page.getByRole('checkbox', { name: /Gray matter/ }).check()
  await expect(page.getByText('Tissue Map does not line up with this Scan')).toBeVisible()
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-overlays', '0')
})

test('AC-13 and Review Focus 2: a failed Scan download shows Retry, and Retry recovers', async ({ page }) => {
  const errors = trackErrors(page)
  await page.route('**/data/t1_s01_n00_i00.*.nii.gz', (r) => r.abort())
  await page.goto('#/explore')
  const retry = page.getByRole('button', { name: 'Retry' })
  await expect(retry).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('alert')).toContainText(/could not load/i)
  await page.unroute('**/data/t1_s01_n00_i00.*.nii.gz')
  await retry.click()
  await ready(page)
  expect(await pixelVariance(page.locator('[data-viewer] canvas'))).toBeGreaterThan(10)
  expect(errors).toEqual([])
})

test('Review Focus 4: without WebGL2 a fallback appears and Findings still works', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext
    const stub = function (this: HTMLCanvasElement, type: string, opts?: unknown) {
      return type === 'webgl2' ? null : (orig as (t: string, o?: unknown) => unknown).call(this, type, opts)
    }
    HTMLCanvasElement.prototype.getContext = stub as typeof orig
  })
  const wasted: string[] = []
  page.on('request', (r) => { if (/MriViewer-|\.nii\.gz/.test(r.url())) wasted.push(r.url()) })
  await page.goto('#/explore')
  await expect(page.getByText(/needs WebGL2/)).toBeVisible()
  await page.waitForLoadState('networkidle')
  // Nothing can draw, so the viewer's code and the Baseline Scan are never downloaded.
  expect(wasted).toEqual([])
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Findings' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Findings')
})

test('phone: one plane at a time with a plane selector', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only')
  await page.goto('#/explore')
  await ready(page)
  const planes = page.getByRole('radiogroup', { name: 'Plane' })
  await expect(planes.getByRole('radio', { name: 'Axial' })).toBeChecked()
  await planes.getByText('Coronal', { exact: true }).click()
  await expect(planes.getByRole('radio', { name: 'Coronal' })).toBeChecked()
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-slice', 'coronal')
})
