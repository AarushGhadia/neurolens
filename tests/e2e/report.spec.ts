import { expect, test, type Page } from '@playwright/test'

const pages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length

async function ready(page: Page) {
  await page.goto('#/report')
  await expect(page.locator('.rung img')).toHaveCount(6)
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.rung img')].every((i) => i.complete && i.naturalWidth > 0))
}

test('FR-408: the report carries the question, methods, results, limitations and citations', async ({ page }) => {
  await ready(page)
  const main = page.locator('main')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('NeuroLens')
  for (const h of ['Question and predictions', 'Method', 'Noise', 'All measurements', 'Limitations', 'Data and citations'])
    await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible()
  await expect(page.getByRole('figure', { name: /CNR by noise/ })).toBeVisible()
  await expect(page.getByRole('figure', { name: /NRMSE by noise/ })).toBeVisible()
  await expect(page.locator('#report-cites li')).toHaveCount(6)
  await expect(main).toContainText('Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results.')
  await expect(main).toContainText('CNR = |mean_GM − mean_WM| / sqrt((var_GM + var_WM) / 2)')
})

test('FR-408: prints to 2–4 pages on A4 and on US Letter', async ({ page, browserName, isMobile }) => {
  test.skip(browserName !== 'chromium' || isMobile, 'page.pdf is desktop Chromium only')
  await ready(page)
  await page.emulateMedia({ media: 'print' })
  for (const format of ['A4', 'Letter'] as const) {
    const n = pages(await page.pdf({ format, printBackground: true }))
    expect(n, `${format} pages`).toBeGreaterThanOrEqual(2)
    expect(n, `${format} pages`).toBeLessThanOrEqual(4)
  }
})
