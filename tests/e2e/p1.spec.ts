import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const volumes = JSON.parse(readFileSync('results/tissue_volumes.json', 'utf8'))
const ready = (page: Page, sel = '[data-viewer]') => expect(page.locator(sel).first()).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })

test.describe('Explore', () => {
  test('FR-108: choosing T2 loads the T2 Scan and explains its contrast', async ({ page }) => {
    await page.goto('#/explore')
    await ready(page)
    await page.getByRole('radiogroup', { name: 'Weighting' }).getByText('T2', { exact: true }).click()
    await expect(page.locator('[data-viewer]')).toHaveAttribute('data-loaded', /t2_s01_n00_i00/, { timeout: 60_000 })
    await expect(page.locator('[data-modality-note]')).toContainText('Fluid is brightest')
    await expect(page.getByRole('region', { name: 'Scan details' })).toContainText('T2-weighted')
  })

  test('FR-205: tissue volumes come from tissue_volumes.json', async ({ page }) => {
    await page.goto('#/explore')
    const box = page.getByRole('region', { name: 'Tissue volumes' })
    await expect(box.locator('[data-volume="gm"]')).toHaveText(`${volumes.gm.ml.toFixed(1)} mL`)
    await expect(box.locator('[data-volume="csf"]')).toHaveText(`${volumes.csf.ml.toFixed(1)} mL`)
    await expect(box.locator('[data-share="wm"]')).toHaveText(`${volumes.wm.percent_of_sum.toFixed(1)}%`)
  })

  test('FR-107: zoom in and reset zoom', async ({ page }) => {
    await page.goto('#/explore')
    await ready(page)
    await page.getByRole('button', { name: 'Zoom in' }).click()
    await expect(page.locator('[data-viewer]')).toHaveAttribute('data-zoom', '1.25')
    await page.getByRole('button', { name: 'Reset zoom' }).click()
    await expect(page.locator('[data-viewer]')).toHaveAttribute('data-zoom', '1')
  })
})

test.describe('Quality Lab', () => {
  test.skip(({ isMobile }) => isMobile, 'two linked panes are desktop only')

  test('FR-107: zooming the Baseline pane zooms the Comparison pane and keeps the crosshair', async ({ page }) => {
    await page.goto('#/quality')
    await ready(page, '[data-pane="baseline"] [data-viewer]')
    await ready(page, '[data-pane="comparison"] [data-viewer]')
    const coords = page.locator('[data-pane="baseline"] [data-coord]')
    const before = await coords.allTextContents()
    await page.locator('[data-pane="baseline"] canvas').hover()
    await page.mouse.wheel(0, -300)
    const zoomA = page.locator('[data-pane="baseline"] [data-viewer]')
    await expect(zoomA).not.toHaveAttribute('data-zoom', '1')
    const z = await zoomA.getAttribute('data-zoom')
    await expect(page.locator('[data-pane="comparison"] [data-viewer]')).toHaveAttribute('data-zoom', z!)
    expect(await coords.allTextContents()).toEqual(before)
  })

  test('FR-309: the wipe shows the Baseline on the left of the wipe line', async ({ page }) => {
    await page.goto('#/quality')
    await ready(page, '[data-pane="comparison"] [data-viewer]')
    await page.getByRole('radiogroup', { name: 'Layout' }).getByText('Wipe').click()
    await expect(page.locator('.pair')).toHaveAttribute('data-mode', 'wipe')
    const wipe = page.getByRole('slider', { name: 'Wipe position' })
    await wipe.fill('30')
    await expect(page.locator('.pair')).toHaveAttribute('style', /--wipe: 30%/)
  })

  test('FR-309: thick-slice Scans cannot be wiped against the 1 mm Baseline', async ({ page }) => {
    await page.goto('#/quality')
    await page.locator('[data-option="t1_s05_n00_i00"]').click()
    await expect(page.getByRole('radiogroup', { name: 'Layout' }).getByRole('radio', { name: 'Wipe' })).toBeDisabled()
  })

  test('FR-310: the shared display window is stated', async ({ page }) => {
    await page.goto('#/quality')
    await expect(page.getByText('Same display window for both Scans')).toBeVisible()
  })

  test('FR-308: every downloaded P1 Scan is offered', async ({ page }) => {
    await page.goto('#/quality')
    for (const id of ['t1_s01_n01_i00', 't1_s01_n07_i00', 't1_s05_n00_i00', 't1_s09_n00_i00', 't1_s01_n00_i20'])
      await expect(page.locator(`[data-option="${id}"]`)).not.toContainText('Not downloaded')
  })
})

test('FR-406: the downloaded CSV equals results/metrics.csv', async ({ page }) => {
  await page.goto('#/findings')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download CSV' }).click()])
  expect(download.suggestedFilename()).toBe('neurolens-metrics.csv')
  const path = await download.path()
  expect(readFileSync(path, 'utf8')).toBe(readFileSync('results/metrics.csv', 'utf8'))
})
