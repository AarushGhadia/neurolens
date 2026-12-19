// Screenshots of the live NeuroLens site for the explainer PDF, with the on-screen box of every element an arrow
// will point at. Usage: node scripts/explainer/capture.mjs [baseURL]   (default: the live site)
// Writes docs/explainer/shots/<name>.jpg and docs/explainer/shots/boxes.json.
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

const BASE = process.argv[2] ?? 'https://aarushghadia.com/neurolens/'
const OUT = 'docs/explainer/shots'
const W = 1440, H = 900
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 })
const boxes = {}

const heading = (name) => page.getByRole('heading', { name, exact: true }).first()
/** The panel, section or card that a heading opens. */
const panelOf = (name) => heading(name).locator('xpath=ancestor-or-self::*[self::section or contains(concat(" ", @class, " "), " panel ")][1]')
const ready = (n = 1) => expect(page.locator('[data-viewer][data-state="ready"]'), n)

async function expect(loc, n) {
  for (let i = 0; i < 240; i++) { if ((await loc.count()) >= n) return; await page.waitForTimeout(250) }
  throw new Error('timed out waiting for the viewer')
}
async function go(route) {
  await page.goto(BASE + route)
  await page.waitForLoadState('networkidle')
}
/** Scroll so `loc` sits `pad` px below the top of the window. */
async function scrollTo(loc, pad = 24) {
  await loc.evaluate((el, pad) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - pad), pad)
  await page.waitForTimeout(600)
}
/** `top`: crop a W × H picture starting this far down a taller window (keeps WebGL canvases unscrolled). */
async function shot(name, targets, top = 0) {
  await page.mouse.move(W - 4, 4)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 84, clip: { x: 0, y: top, width: W, height: H } })
  boxes[name] = {}
  for (const [id, loc] of Object.entries(targets)) {
    const b = await loc.boundingBox()
    if (!b) throw new Error(`${name}: no box for ${id}`)
    boxes[name][id] = { x: Math.round(b.x), y: Math.round(b.y - top), w: Math.round(b.width), h: Math.round(b.height) }
  }
  console.log(`${name}: ${Object.keys(targets).length} targets`)
}

// 1. Explore Brain, as it opens.
await go('#/explore')
await ready()
await page.waitForTimeout(1200)
await shot('explore', {
  planes: page.getByRole('radiogroup', { name: 'Plane' }),
  viewer: page.locator('[data-viewer]'),
  readout: page.locator('.readout'),
  model: panelOf('Anatomical Model'),
  weighting: panelOf('Weighting'),
  display: panelOf('Display'),
  tissue: heading('Tissue Maps'),
  sliders: page.locator('.slice-sliders, .viewer-panel input[type=range]').first(),
})

// 2. Explore with the gray and white matter Tissue Maps drawn on top.
await page.getByRole('checkbox', { name: 'Gray matter' }).check()
await page.getByRole('checkbox', { name: 'White matter' }).check()
await expect(page.locator('[data-viewer][data-overlays="2"]'), 1)
await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(1500)
await shot('overlay', {
  viewer: page.locator('[data-viewer]'),
  legend: page.locator('[data-legend]'),
})
await page.setViewportSize({ width: W, height: 1500 })
await page.waitForTimeout(1500)
const detailsTop = Math.round((await heading('Scan details').boundingBox()).y) - 420
await shot('details', {
  details: panelOf('Scan details'),
  noise: page.getByText('Noise', { exact: true }).first(),
  volumes: panelOf('Tissue volumes'),
  maps: panelOf('Tissue Maps'),
}, detailsTop)
await page.setViewportSize({ width: W, height: H })

// 3. Quality Lab: the default comparison (9% noise).
await go('#/quality')
await ready(2)
await page.waitForTimeout(1500)
await shot('quality', {
  finding: page.locator('.finding'),
  ladder: page.getByRole('region', { name: 'Noise Ladder' }),
  chooser: page.locator('fieldset').filter({ has: page.locator('legend', { hasText: 'Comparison Scan' }) }).first(),
  baseline: page.locator('[data-pane="baseline"]'),
  comparison: page.locator('[data-pane="comparison"]'),
  settings: page.locator('[data-pane="comparison"] [data-settings]'),
})
await scrollTo(heading('Measured against the Baseline'), 220)
await shot('measured', {
  measured: panelOf('Measured against the Baseline'),
  cnrChart: panelOf('CNR by noise level'),
  nrmseChart: panelOf('NRMSE by noise level'),
  approx: panelOf('Browser Approximation'),
})

// 4. Quality Lab: the wipe view.
await page.evaluate(() => window.scrollTo(0, 0))
await page.getByRole('radiogroup', { name: 'Layout' }).getByText('Wipe', { exact: true }).click()
await page.waitForTimeout(1500)
await scrollTo(page.getByRole('radiogroup', { name: 'Layout' }), 24)
await shot('wipe', {
  line: page.locator('.wipe-line'),
  slider: page.getByLabel('Wipe position'),
  stage: page.locator('.pair'),
})

// 5. Findings.
await go('#/findings')
await page.waitForTimeout(1000)
await shot('findings', {
  finding: page.locator('.finding'),
  question: page.locator('.intro-grid > *').first(),
  terms: page.locator('.intro-grid > *').nth(1),
})
await scrollTo(heading('Slice thickness'), 40)
await shot('charts', {
  thickText: panelOf('Slice thickness'),
  thick: page.locator('section[aria-labelledby="thick-title"] svg').first(),
  volume: page.locator('section[aria-labelledby="thick-title"] svg').nth(1),
  inu: page.locator('section[aria-labelledby="inu-title"] svg').first(),
})
await scrollTo(heading('The pre-registered predictions'), 40)
await shot('predictions', {
  verdicts: page.locator('section[aria-labelledby="h-title"] [data-verdict]').first(),
  h2: page.locator('section[aria-labelledby="h-title"] [data-verdict]').nth(1),
  h3: page.locator('section[aria-labelledby="h-title"] [data-verdict]').nth(2),
  text: heading('The pre-registered predictions'),
})
await scrollTo(heading('All measurements'), 40)
await shot('table', {
  table: page.locator('section[aria-labelledby="table-title"] table'),
  buttons: page.getByRole('link', { name: 'Printable report' }),
  csv: page.getByRole('button', { name: 'Download CSV' }).or(page.getByRole('link', { name: 'Download CSV' })).first(),
  limits: panelOf('Limitations'),
})

// 6. About & Methods and the printable report.
await go('#/about')
await page.waitForTimeout(800)
await shot('about', {
  contents: page.getByRole('navigation').filter({ hasText: 'What NeuroLens is' }).last(),
  who: panelOf('Who made this'),
  cites: panelOf('Data and citations'),
  article: heading('What NeuroLens is'),
})
await go('#/report')
await page.waitForTimeout(800)
await shot('report', {
  print: page.getByRole('button', { name: 'Print or save as PDF' }),
  predictions: heading('Question and predictions'),
  method: heading('Method'),
})

writeFileSync(`${OUT}/boxes.json`, JSON.stringify({ width: W, height: H, boxes }, null, 2) + '\n')
await browser.close()
