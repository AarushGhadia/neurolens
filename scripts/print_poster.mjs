// Print docs/poster/poster.html to docs/poster/poster.pdf as ONE page, laid out at 1440px wide.
// Usage: node scripts/print_poster.mjs   (after .venv/bin/python scripts/build_poster.py)
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'

const src = resolve('docs/poster/poster.html')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('file://' + src)
await page.evaluate(() => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in')))
await page.evaluate(() => document.fonts.ready)
await page.waitForLoadState('networkidle')
await page.emulateMedia({ media: 'screen' })
const height = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight))
await page.pdf({ path: resolve('docs/poster/poster.pdf'), width: '1440px', height: `${height + 2}px`, printBackground: true, pageRanges: '1' })
await browser.close()
console.log(`docs/poster/poster.pdf: 1440 × ${height}px, one page`)
