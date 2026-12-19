import { expect, test } from '@playwright/test'

const CAPTION = 'Approximation made in your browser, not a BrainWeb simulation'

test.describe('Browser Approximation (FR-311)', () => {
  test('shows an approximation in the Comparison pane, labelled, unmeasured, and goes back', async ({ page, isMobile }) => {
    await page.goto('#/quality')
    await expect(page.locator('[data-viewer]').first()).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
    const panel = page.getByRole('region', { name: 'Browser Approximation' })
    await panel.getByText('Noise', { exact: true }).click()
    await panel.getByRole('button', { name: 'Show approximation' }).click()
    const comparison = isMobile ? page.locator('[data-pane]') : page.locator('[data-pane="comparison"]')
    if (isMobile) await page.getByRole('radiogroup', { name: 'Showing' }).getByText('Comparison').click()
    // The worker downloads and processes ~7 million voxels: allow it time on slow (software-GL) machines.
    await expect(comparison).toContainText(CAPTION, { timeout: 30_000 })
    await expect(comparison.locator('[data-viewer]')).toHaveAttribute('data-loaded', /^blob:/, { timeout: 60_000 })
    await expect(comparison.locator('[data-viewer]')).toHaveAttribute('data-state', 'ready')
    await expect(page.getByRole('region', { name: 'Measured against the Baseline' })).toContainText('Not measured')
    await panel.getByRole('button', { name: 'Back to BrainWeb Scans' }).click()
    await expect(page.locator('main')).not.toContainText(CAPTION)
  })

  test('never appears on Findings', async ({ page }) => {
    await page.goto('#/findings')
    await expect(page.locator('main')).toContainText('All measurements')
    await expect(page.locator('main')).not.toContainText(/approximation/i)
  })
})

test.describe('3D view (FR-109)', () => {
  test('is a desktop option in Explore that renders the Scan', async ({ page, isMobile }) => {
    await page.goto('#/explore')
    const planes = page.getByRole('radiogroup', { name: 'Plane' })
    if (isMobile) {
      await expect(planes.getByText('3D', { exact: true })).toHaveCount(0)
      return
    }
    await expect(page.locator('[data-viewer]')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
    await planes.getByText('3D', { exact: true }).click()
    await expect(page.locator('[data-viewer]')).toHaveAttribute('data-slice', 'render')
    await expect(page.locator('.hint')).toContainText('Drag to rotate')
  })
})
