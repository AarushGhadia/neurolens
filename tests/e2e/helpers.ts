import type { Locator, Page } from '@playwright/test'
import { PNG } from 'pngjs'

/** Luminance variance of an element's screenshot: 0 for a blank canvas. */
export async function pixelVariance(el: Locator): Promise<number> {
  const png = PNG.sync.read(await el.screenshot())
  let n = 0, sum = 0, sum2 = 0
  for (let i = 0; i < png.data.length; i += 16) {
    const l = 0.2126 * png.data[i] + 0.7152 * png.data[i + 1] + 0.0722 * png.data[i + 2]
    n++; sum += l; sum2 += l * l
  }
  const mean = sum / n
  return sum2 / n - mean * mean
}

/** Rewrite (or, with null, remove) one record of public/data/manifest.json for this page only. */
export async function patchManifest(page: Page, id: string, patch: Record<string, unknown> | null) {
  await page.route('**/data/manifest.json', async (route) => {
    const res = await route.fetch()
    const rows = (await res.json()) as Record<string, unknown>[]
    const json = patch === null ? rows.filter((r) => r.id !== id) : rows.map((r) => (r.id === id ? { ...r, ...patch } : r))
    await route.fulfill({ response: res, json })
  })
}

/** Collect uncaught page errors. */
export function trackErrors(page: Page): Error[] {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  return errors
}
