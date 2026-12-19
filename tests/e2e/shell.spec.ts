import { expect, test } from '@playwright/test'

const PAGES: [string, RegExp][] = [
  ['#/explore', /Explore Brain/],
  ['#/quality', /Quality Lab/],
  ['#/findings', /Findings/],
  ['#/about', /About & Methods/],
]

for (const [hash, title] of PAGES) {
  test(`${hash} renders its heading and the BrainWeb citation`, async ({ page }) => {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page.getByRole('contentinfo')).toContainText('BrainWeb')
    await expect(page.getByRole('contentinfo')).toContainText('Built with Claude')
    await expect(page.getByText(/simulated normal-brain MRI/i).first()).toBeVisible()
  })
}

test('refreshing on Findings stays on Findings (NFR-08)', async ({ page }) => {
  await page.goto('#/findings')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Findings/)
})

test('an unknown route falls back to Explore Brain', async ({ page }) => {
  await page.goto('#/nowhere')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Explore Brain/)
})

test('navigation marks the current page', async ({ page }) => {
  await page.goto('#/quality')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Quality Lab' })).toHaveAttribute('aria-current', 'page')
  await nav.getByRole('link', { name: 'Findings' }).click()
  await expect(page).toHaveURL(/#\/findings$/)
  await expect(nav.getByRole('link', { name: 'Findings' })).toHaveAttribute('aria-current', 'page')
})

test('phone: the rail is replaced by a labelled bottom bar', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only')
  await page.goto('#/explore')
  const nav = page.getByRole('navigation', { name: 'Main' })
  const box = await nav.boundingBox()
  const vh = page.viewportSize()!.height
  expect(box!.y + box!.height).toBeGreaterThan(vh - 2)
  expect(box!.width).toBeGreaterThan(300)
  await expect(nav.getByText('Quality', { exact: true })).toBeVisible()
})
