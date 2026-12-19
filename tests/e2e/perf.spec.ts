import { writeFileSync } from 'node:fs'
import { expect, test, type Browser } from '@playwright/test'
import { PNG } from 'pngjs'

// Performance budget (plan, Global Constraints): on a 20 Mbps, 40 ms connection with a cold cache, the Baseline
// Scan is drawn on #/explore within 3.0 s of navigation. One sample on a shared machine varies by about ±0.15 s,
// so three cold loads are measured, each in a fresh browser context, and the median is held to the budget.
const BUDGET_MS = 3000
const RUNS = 3
const RESULT = 'docs/performance.json'

async function coldLoad(browser: Browser, baseURL: string): Promise<number> {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.clearBrowserCache')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 40, downloadThroughput: 20e6 / 8, uploadThroughput: 10e6 / 8,
  })
  // Time from navigation start to the viewer reporting the Scan drawn (data-state="ready").
  await page.addInitScript(() => {
    new MutationObserver((_, obs) => {
      if (document.querySelector('[data-viewer]')?.getAttribute('data-state') === 'ready') {
        ;(window as unknown as { __readyAt: number }).__readyAt = performance.now()
        obs.disconnect()
      }
    }).observe(document, { subtree: true, attributes: true, childList: true, attributeFilter: ['data-state'] })
  })
  await page.goto('#/explore')
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-state', 'ready', { timeout: 30_000 })
  const ms = await page.evaluate(() => (window as unknown as { __readyAt: number }).__readyAt)

  // The canvas is not blank: the brain is drawn, not just a black rectangle.
  const png = PNG.sync.read(await page.locator('[data-viewer] canvas').screenshot())
  let bright = 0
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i] > 60) bright++
  expect(bright / (png.width * png.height)).toBeGreaterThan(0.05)
  await context.close()
  return Math.round(ms)
}

test('cold load of Explore Brain draws the Baseline Scan within 3 s at 20 Mbps (median of 3)', async ({ browser }, info) => {
  test.skip(info.project.name !== 'perf', 'measured alone in the perf project')
  test.setTimeout(180_000)
  const runs: number[] = []
  for (let i = 0; i < RUNS; i++) runs.push(await coldLoad(browser, info.project.use.baseURL!))
  const median = [...runs].sort((a, b) => a - b)[Math.floor(RUNS / 2)]
  writeFileSync(RESULT, JSON.stringify({
    route: '#/explore', network: '20 Mbps down, 40 ms latency, cold cache', runsMs: runs, medianMs: median,
    budgetMs: BUDGET_MS, measuredOn: new Date().toISOString().slice(0, 10),
  }, null, 2) + '\n')
  console.log(`Baseline drawn: ${runs.join(', ')} ms; median ${median} ms`)
  expect(median).toBeLessThanOrEqual(BUDGET_MS)
})
