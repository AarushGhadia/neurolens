import { copyFileSync, mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// FR-407 deliverable: a captioned walk-through video, about 2 minutes, 1440×900, no voiceover.
// Slow on purpose, so it runs only when asked: DEMO_VIDEO=1 npx playwright test demo-video --project desktop
const OUT = 'docs/video/neurolens-demo.webm'
// The fixed authorship line and the six citations, as in src/content/credits.tsx (DATA_TERMS.md requires them in the video).
const AUTHORSHIP = 'Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results.'
const CITATIONS = [
  'BrainWeb: Simulated Brain Database, brainweb.bic.mni.mcgill.ca',
  'Cocosco, Kollokian, Kwan, Evans. NeuroImage 5(4), part 2/4, S425, 1997.',
  'Kwan, Evans, Pike. IEEE Transactions on Medical Imaging 18(11):1085–1097, 1999.',
  'Kwan, Evans, Pike. Visualization in Biomedical Computing, LNCS 1131:135–140, 1996.',
  'Collins, Zijdenbos, Kollokian, Sled, Kabani, Holmes, Evans. IEEE Transactions on Medical Imaging 17(3):463–468, 1998.',
  'Aubert-Broche, Griffin, Pike, Evans, Collins. IEEE Transactions on Medical Imaging 25(11):1410–1416, 2006.',
].join('\n')
test.use({ viewport: { width: 1440, height: 900 }, video: { mode: 'on', size: { width: 1440, height: 900 } } })

/** Show a caption bar at the bottom of the page (on-page text, so it is part of the recording). */
async function caption(page: Page, text: string, holdMs: number) {
  await page.evaluate((t) => {
    let bar = document.getElementById('demo-caption')
    if (!bar) {
      bar = document.createElement('div')
      bar.id = 'demo-caption'
      bar.dataset.caption = ''
      Object.assign(bar.style, {
        whiteSpace: 'pre-line',
        position: 'fixed', left: '50%', bottom: '28px', transform: 'translateX(-50%)', maxWidth: '1000px',
        padding: '14px 22px', background: '#0b0b0c', color: '#f2f2f3', font: '500 22px/1.4 "Public Sans", sans-serif',
        zIndex: '1000', textAlign: 'center',
      })
      document.body.appendChild(bar)
    }
    bar.textContent = t
    bar.style.display = t ? 'block' : 'none'
  }, text)
  await page.waitForTimeout(holdMs)
}

/** Scroll so `selector` sits at the top of the window, clear of the caption bar. */
const toTop = (page: Page, selector: string) => page.locator(selector).first().evaluate((e) => e.scrollIntoView({ block: 'start' }))

const ready = (page: Page) => expect(page.locator('[data-viewer]').first()).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })

test('demo walk-through video', async ({ page }, info) => {
  test.skip(!process.env.DEMO_VIDEO || info.project.name !== 'desktop', 'set DEMO_VIDEO=1 to record the demo')
  test.setTimeout(300_000)

  // 1. Explore Brain
  await page.goto('#/explore')
  await expect(page.getByRole('heading', { level: 1, name: 'Explore Brain' })).toBeVisible()
  await ready(page)
  await caption(page, 'NeuroLens: an interactive lab for simulated brain MRI image quality. Every image is a BrainWeb simulation.', 6000)
  await caption(page, 'Explore Brain shows a simulated T1-weighted MRI of a normal adult brain in three planes.', 6000)
  const axial = page.getByLabel('Axial slice (z, mm)')
  for (const z of ['30', '45', '10', '-10', '18']) { await axial.fill(z); await page.waitForTimeout(900) }
  await caption(page, 'Moving the axial slider steps through the brain one 1 mm slice at a time.', 4000)
  await caption(page, '', 0)
  await page.getByRole('radiogroup', { name: 'Weighting' }).getByText('T2', { exact: true }).click()
  await ready(page)
  await caption(page, 'The same brain as a T2-weighted scan: fluid is now bright and white matter dark.', 6000)
  await page.getByRole('radiogroup', { name: 'Weighting' }).getByText('T1', { exact: true }).click()
  await ready(page)

  // 2. Tissue Map overlays
  await caption(page, '', 0)
  await page.getByRole('checkbox', { name: 'Gray matter' }).check()
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-overlays', '1', { timeout: 60_000 })
  await toTop(page, 'main h1')
  await caption(page, 'BrainWeb also gives the ground truth: where each tissue really is. Here, gray matter.', 7000)
  await caption(page, '', 0)
  await page.getByRole('checkbox', { name: 'White matter' }).check()
  await expect(page.locator('[data-viewer]')).toHaveAttribute('data-overlays', '2', { timeout: 60_000 })
  await toTop(page, 'main h1')
  await caption(page, 'Add white matter. These Tissue Maps are what every quality measurement is checked against.', 7000)

  // 3. Quality Lab at 9% noise
  await page.goto('#/quality')
  await expect(page.getByRole('heading', { level: 1, name: 'Quality Lab' })).toBeVisible()
  await caption(page, 'Quality Lab: the Noise Ladder shows one patch of cortex at every noise level, with its measured contrast-to-noise ratio.', 8000)
  await caption(page, '', 0)
  await page.locator('[data-option="t1_s01_n09_i00"]').click()
  await expect(page.locator('[data-pane="comparison"] [data-viewer]')).toHaveAttribute('data-loaded', /t1_s01_n09_i00/, { timeout: 60_000 })
  await toTop(page, '[data-pane="baseline"]')
  await page.waitForTimeout(800)
  await caption(page, 'The clean Baseline Scan beside the same brain simulated with 9% noise.', 8000)
  await caption(page, 'Both use the same display window, so the difference you see is the noise, not a brightness change.', 8000)
  await caption(page, '', 0)
  await page.locator('[data-option="t1_s03_n00_i00"]').click()
  await expect(page.locator('[data-pane="comparison"] [data-viewer]')).toHaveAttribute('data-loaded', /t1_s03_n00_i00/, { timeout: 60_000 })
  await toTop(page, '[data-pane="baseline"]')
  await page.waitForTimeout(800)
  await caption(page, 'A 3 mm slice: each image averages three times as much tissue, so edges blur.', 8000)

  // 4. Findings
  await page.goto('#/findings')
  await expect(page.getByRole('heading', { level: 1, name: 'Findings' })).toBeVisible()
  await caption(page, '', 0)
  await caption(page, 'Findings: the measured results for every Scan, against predictions written down before measuring.', 8000)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 380); await page.waitForTimeout(1600) }
  await caption(page, 'Contrast-to-noise ratio falls as noise rises; the error against the clean scan grows.', 8000)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 380); await page.waitForTimeout(1600) }
  await caption(page, 'Simulated images from BrainWeb (McConnell Brain Imaging Centre, McGill).', 6000)
  await caption(page, AUTHORSHIP, 6000)
  await page.evaluate(() => { document.getElementById('demo-caption')!.style.fontSize = '17px' })
  await caption(page, CITATIONS, 12000)
  await expect(page.locator('[data-caption]')).toContainText('Aubert-Broche')

  const video = page.video()
  await page.close()
  mkdirSync('docs/video', { recursive: true })
  copyFileSync(await video!.path(), OUT)
})
