import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const rows = JSON.parse(readFileSync('results/metrics.json', 'utf8')) as { asset_id: string; comparison_type: string; noise_pct: number; cnr: number | null; nrmse: number | null }[]

test('AC-14: every plotted noise value equals results/metrics.json', async ({ page }) => {
  await page.goto('#/findings')
  const noise = rows.filter((r) => r.comparison_type === 'self' || r.comparison_type === 'noise').sort((a, b) => a.noise_pct - b.noise_pct)
  const cnr = page.getByRole('figure', { name: /CNR by noise/ })
  const nrmse = page.getByRole('figure', { name: /NRMSE by noise/ })
  for (const r of noise) {
    await expect(cnr.locator(`[aria-label="${r.noise_pct}%: ${r.cnr!.toFixed(2)}"]`)).toHaveCount(1)
    await expect(nrmse.locator(`[aria-label="${r.noise_pct}%: ${r.nrmse!.toFixed(3)}"]`)).toHaveCount(1)
  }
})

test('a thickness row shows a dash for NRMSE', async ({ page }) => {
  await page.goto('#/findings')
  const row = page.getByRole('row', { name: /Slice thickness 3 mm/ })
  await expect(row.locator('[data-col="nrmse"]')).toHaveText('—')
})

test('AC-17: the page says simulated and makes no clinical claims', async ({ page }) => {
  await page.goto('#/findings')
  const text = (await page.locator('body').innerText()).toLowerCase()
  expect(text).toContain('simulated')
  expect(text).not.toMatch(/diagnos|detect/)
  expect(text.replaceAll('no patients', '')).not.toContain('patient')
})

test('Findings never downloads the viewer or any Scan', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('#/findings')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Findings')
  await page.waitForLoadState('networkidle')
  expect(requests.filter((u) => /MriViewer|\.nii\.gz/.test(u))).toEqual([])
})
