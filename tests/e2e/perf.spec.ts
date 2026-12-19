import { writeFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// NFR performance budget: on a 20 Mbps, 40 ms connection with a cold cache, the Baseline Scan is drawn on
// #/explore within 3 s of navigation. Desktop only (one measurement, one number for docs/performance.md).
const BUDGET_MS = 3000
const RESULT = 'docs/performance.json'

test('cold load of Explore Brain draws the Baseline Scan within 3 s at 20 Mbps', async ({ page, context, browserName }, info) => {
  test.skip(info.project.name !== 'desktop' || browserName !== 'chromium', 'one desktop Chromium measurement')
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.clearBrowserCache')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 40, downloadThroughput: (20e6 / 8), uploadThroughput: (10e6 / 8),
  })
  // Time from navigation start to the viewer reporting the Scan drawn (data-state="ready").
  await page.addInitScript(() => {
    new MutationObserver((_, obs) => {
      const v = document.querySelector('[data-viewer]')
      if (v?.getAttribute('data-state') === 'ready') {
        ;(window as unknown as { __readyAt: number }).__readyAt = performance.now()
        obs.disconnect()
      }
    }).observe(document, { subtree: true, attributes: true, childList: true, attributeFilter: ['data-state'] })
  })
  const t0 = Date.now()
  if (process.env.PERF_DEBUG) {
    page.on('request', (r) => { if (/nii|MriViewer/.test(r.url())) console.log('req', Date.now() - t0, r.url().split('/').pop()) })
    page.on('requestfinished', (r) => { if (/nii|MriViewer/.test(r.url())) console.log('done', Date.now() - t0, r.url().split('/').pop()) })
  }
  await page.goto('#/explore')
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-state', 'ready', { timeout: 30_000 })
  const ms = await page.evaluate(() => (window as unknown as { __readyAt: number }).__readyAt)

  // The canvas is not blank: the brain is drawn, not just a black rectangle.
  const shot = await page.locator('[data-viewer] canvas').screenshot()
  const { PNG } = await import('pngjs').catch(() => ({ PNG: null }))
  if (PNG) {
    const png = PNG.sync.read(shot)
    let bright = 0
    for (let i = 0; i < png.data.length; i += 4) if (png.data[i] > 60) bright++
    expect(bright / (png.width * png.height)).toBeGreaterThan(0.05)
  } else {
    expect(shot.length).toBeGreaterThan(20_000) // a blank canvas compresses to a few KB
  }

  writeFileSync(RESULT, JSON.stringify({ route: '#/explore', network: '20 Mbps down, 40 ms latency, cold cache',
    baselineDrawnMs: Math.round(ms), budgetMs: BUDGET_MS, measuredOn: new Date().toISOString().slice(0, 10) }, null, 2) + '\n')
  console.log(`Baseline drawn at ${Math.round(ms)} ms`)
  if (process.env.PERF_DEBUG) console.log(JSON.stringify(await page.evaluate(() => performance.getEntriesByType('resource').map((r) => {
    const e = r as PerformanceResourceTiming
    return [e.name.split('/').pop(), Math.round(e.startTime), Math.round(e.responseEnd), e.encodedBodySize]
  })), null, 0))
  expect(ms).toBeLessThanOrEqual(BUDGET_MS)
})
