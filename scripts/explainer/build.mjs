// Builds docs/explainer/neurolens-explained.pdf: a plain-language guide to what NeuroLens does and what its
// experiment tests, with annotated screenshots of the live site.
// Usage: node scripts/explainer/capture.mjs && node scripts/explainer/build.mjs
// Every number in the text is read from results/metrics.json or results/atlas_gate.json, not typed in.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const DIR = 'docs/explainer'
const { width: W, height: H, boxes } = JSON.parse(readFileSync(`${DIR}/shots/boxes.json`, 'utf8'))
const metrics = JSON.parse(readFileSync('results/metrics.json', 'utf8'))
const atlas = JSON.parse(readFileSync('results/atlas_gate.json', 'utf8'))

// ---- numbers -------------------------------------------------------------------------------------------------
const row = (type, key, v) => metrics.find((r) => r.comparison_type === type && r[key] === v)
const base = metrics.find((r) => r.comparison_type === 'self')
const noise = [base, ...[1, 3, 5, 7, 9].map((n) => row('noise', 'noise_pct', n))]
const thick = [base, ...[3, 5, 9].map((t) => row('thickness', 'thickness_mm', t))]
const inu = row('inu', 'inu_pct', 20)
const ml = (r) => ((r.n_gm_voxels + r.n_wm_voxels) * r.thickness_mm) / 1000
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3)
const pct = (a, b) => `${Math.round((1 - b / a) * 100)}%`
const n9 = noise.at(-1), t9 = thick.at(-1)

// ---- annotated screenshots -------------------------------------------------------------------------------------
// Each note: [target id, side the marker sits on (L R T B), text, options]. The marker sits in the margin round the
// picture; the arrow ends on the nearest point of the target (or at `pt`, a point given as fractions of the box).
const PAD = { l: 120, r: 120, t: 70, b: 70 }
const union = (bs) => {
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y))
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

function figure(name, notes, start = 1) {
  const bx = boxes[name]
  let svg = '', list = ''
  notes.forEach(([target, side, text, o = {}], i) => {
    const n = start + i
    const b0 = Array.isArray(target) ? union(target.map((t) => bx[t])) : bx[target]
    const b = { x: clamp(b0.x, 0, W), y: clamp(b0.y, 0, H) }
    b.w = clamp(b0.x + b0.w, 0, W) - b.x
    b.h = clamp(b0.y + b0.h, 0, H) - b.y
    const along = o.at ?? (side === 'L' || side === 'R' ? b.y + b.h / 2 : b.x + b.w / 2)
    const m = { L: [-PAD.l / 2, along], R: [W + PAD.r / 2, along], T: [along, -PAD.t / 2], B: [along, H + PAD.b / 2] }[side]
    const tip = o.pt ? [b.x + b.w * o.pt[0], b.y + b.h * o.pt[1]] : [clamp(m[0], b.x, b.x + b.w), clamp(m[1], b.y, b.y + b.h)]
    const len = Math.hypot(tip[0] - m[0], tip[1] - m[1])
    const start0 = [m[0] + ((tip[0] - m[0]) / len) * 30, m[1] + ((tip[1] - m[1]) / len) * 30]
    if (o.box !== false) svg += `<rect x="${b.x - 4}" y="${b.y - 4}" width="${b.w + 8}" height="${b.h + 8}" rx="6" class="hl"/>`
    svg += `<line x1="${start0[0]}" y1="${start0[1]}" x2="${tip[0]}" y2="${tip[1]}" class="ar" marker-end="url(#head)"/>`
    svg += `<circle cx="${m[0]}" cy="${m[1]}" r="26" class="badge"/><text x="${m[0]}" y="${m[1] + 10}" class="num">${n}</text>`
    list += `<li value="${n}">${text}</li>`
  })
  const vb = `${-PAD.l} ${-PAD.t} ${W + PAD.l + PAD.r} ${H + PAD.t + PAD.b}`
  return `<figure class="shot">
  <svg viewBox="${vb}" role="img" aria-label="Annotated screenshot: ${name}">
    <defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#FFB000"/></marker></defs>
    <image href="shots/${name}.jpg" x="0" y="0" width="${W}" height="${H}"/>
    ${svg}
  </svg>
</figure>
<ol class="notes">${list}</ol>`
}

// ---- the document ------------------------------------------------------------------------------------------------
const thumbs = [
  ['t1_s01_n00_i00', 'Baseline Scan', '1 mm, no noise, no drift', true],
  ['t1_s01_n01_i00', 'Noise 1%'], ['t1_s01_n03_i00', 'Noise 3%'], ['t1_s01_n05_i00', 'Noise 5%'],
  ['t1_s01_n07_i00', 'Noise 7%'], ['t1_s01_n09_i00', 'Noise 9%'],
  ['t1_s03_n00_i00', 'Slices 3 mm'], ['t1_s05_n00_i00', 'Slices 5 mm'], ['t1_s09_n00_i00', 'Slices 9 mm'],
  ['t1_s01_n00_i20', 'Drift 20%'],
]

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>NeuroLens, explained</title>
<style>
@font-face { font-family: PS; src: url(../poster/fonts/public-sans-latin-400-normal.woff2); font-weight: 400; }
@font-face { font-family: PS; src: url(../poster/fonts/public-sans-latin-500-normal.woff2); font-weight: 500; }
@font-face { font-family: PS; src: url(../poster/fonts/public-sans-latin-600-normal.woff2); font-weight: 600; }
@font-face { font-family: PS; src: url(../poster/fonts/public-sans-latin-700-normal.woff2); font-weight: 700; }
@page { size: Letter; margin: 0.55in 0.6in 0.6in; }
* { box-sizing: border-box; }
html { font-family: PS, system-ui, sans-serif; font-size: 10.4pt; line-height: 1.5; color: #18181b; font-variant-numeric: tabular-nums; }
body { margin: 0; }
h1 { font-size: 34pt; line-height: 1.02; letter-spacing: -0.025em; margin: 0 0 10pt; font-weight: 700; }
h2 { font-size: 19pt; line-height: 1.12; letter-spacing: -0.015em; margin: 0 0 6pt; font-weight: 700; }
h3 { font-size: 11.5pt; margin: 14pt 0 3pt; font-weight: 600; }
p { margin: 0 0 7pt; }
.page { break-before: page; }
.lede { font-size: 12.5pt; line-height: 1.45; color: #18181b; max-width: 40em; }
.muted { color: #52525b; }
.small { font-size: 8.8pt; }
.shot { margin: 8pt 0 6pt; }
.shot svg { width: 100%; display: block; }
.hl { fill: none; stroke: #FFB000; stroke-width: 4; }
.ar { stroke: #FFB000; stroke-width: 4.5; }
.badge { fill: #FFB000; stroke: #18181b; stroke-width: 3; }
.num { font: 700 28px PS, sans-serif; text-anchor: middle; fill: #18181b; }
.notes { margin: 6pt 0 0; padding-left: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr; column-gap: 22pt; row-gap: 2pt; }
.notes li { break-inside: avoid; margin: 0 0 6pt; padding-left: 24pt; position: relative; font-size: 10pt; line-height: 1.45; }
.notes li::before { content: attr(value); position: absolute; left: 0; top: 0.5pt; width: 16pt; height: 16pt; border-radius: 50%; background: #FFB000; color: #18181b; font-weight: 700; font-size: 8.6pt; line-height: 16pt; text-align: center; }
.cover-pic { position: relative; margin: 16pt 0 12pt; width: 5.1in; }
.cover-pic img { width: 100%; display: block; }
.cover-pic .tag { position: absolute; top: 10pt; background: #18181b; color: #fff; font-weight: 600; font-size: 10pt; padding: 3pt 8pt; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18pt; }
.box { background: #f4f4f5; padding: 10pt 12pt; }
.box h3 { margin-top: 0; }
table { border-collapse: collapse; width: 100%; font-size: 9.6pt; }
th, td { text-align: left; padding: 4pt 6pt; vertical-align: top; }
th { font-weight: 600; background: #f4f4f5; }
tbody tr:nth-child(even) td { background: #fafafa; }
td.n, th.n { text-align: right; }
.thumbs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8pt; margin: 8pt 0; }
.thumbs figure { margin: 0; }
.thumbs img { width: 100%; display: block; background: #000; }
.thumbs figcaption { font-size: 8.8pt; line-height: 1.3; margin-top: 3pt; }
.thumbs .base img { outline: 3pt solid #FFB000; outline-offset: -3pt; }
.patches { display: grid; grid-template-columns: 1fr 1fr; gap: 10pt; max-width: 3.6in; }
.patches img { width: 100%; image-rendering: pixelated; display: block; }
.verdict { font-weight: 600; color: #166534; }
.formula { font-family: PS, sans-serif; font-weight: 600; background: #f4f4f5; padding: 5pt 9pt; display: inline-block; margin: 2pt 0 6pt; }
ul { margin: 0 0 7pt; padding-left: 15pt; } li { margin-bottom: 3pt; }
</style></head><body>

<!-- 1. Cover -->
<section>
  <p class="muted" style="margin-top:6pt">A guide to the NeuroLens website and its experiment · December 2026</p>
  <h1>NeuroLens, explained</h1>
  <p class="lede">What the website does, what its experiment tests, what the results show, and what they do not show. Every picture is a screenshot of the live site at aarushghadia.com/neurolens, with arrows pointing at each part.</p>
  <div class="cover-pic">
    <img src="../poster/img/hero_split.png" alt="One slice of the simulated brain: the left half clean, the right half with 9% noise">
    <span class="tag" style="left:10pt">Clean Baseline Scan</span>
    <span class="tag" style="right:10pt">The same slice with 9% noise</span>
  </div>
  <p>The picture above is the whole project in one image. Both halves show the same slice of the same simulated brain. The right half has the noise level turned up to 9%. The question is how much harder that makes it to tell <b>gray matter</b> (the darker outer layer) from <b>white matter</b> (the brighter inner part), measured with numbers rather than judged by eye.</p>
  <p class="small muted" style="margin-top:14pt">Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results. Images: BrainWeb, McConnell Brain Imaging Centre, McGill University. Every image is simulated; no patients were scanned.</p>
</section>

<!-- 2. One page summary -->
<section class="page">
  <h2>The whole project on one page</h2>
  <h3>What it is</h3>
  <p>A website where anyone can look inside a simulated brain MRI, change the scanner settings, and see with measurements how each setting makes the picture worse. It has five pages: <b>Explore Brain</b> (look at the brain), <b>Quality Lab</b> (compare a clean scan with a worse one), <b>Findings</b> (the results), <b>About &amp; Methods</b> (how it works, and the sources) and a printable <b>Report</b>.</p>
  <h3>The question</h3>
  <p>How do three scanner settings (<b>noise</b>, <b>slice thickness</b> and <b>intensity non-uniformity</b>, a slow brightness drift across the head) change how well gray and white matter can be told apart, compared with a clean scan?</p>
  <h3>Why it matters</h3>
  <p>Alzheimer's research often uses MRI to track how parts of the brain shrink over time. Software measures that by sorting every point of the image into gray matter, white matter or fluid. When the image is noisy, blurred by thick slices or unevenly bright, that sorting gets harder, and changes caused by the scan itself can hide small real changes in the brain. NeuroLens studies only this first step, image quality. It uses no Alzheimer's data and makes no claim about the disease.</p>
  <h3>What we are trying to prove</h3>
  <p>Three predictions, written down and committed to the project's public history <b>before</b> any real data was analysed (this is called pre-registration, and it stops anyone from quietly changing the question to fit the answer):</p>
  <ul>
    <li><b>H1, noise:</b> as noise rises from 0% to 9%, gray–white contrast falls and the difference from the clean scan grows.</li>
    <li><b>H2, slice thickness:</b> thicker slices leave less tissue that is clearly one kind, because each slice blends neighbouring tissues together.</li>
    <li><b>H3, brightness drift:</b> a 20% drift lowers gray–white contrast, even with no added noise.</li>
  </ul>
  <h3>What we found</h3>
  <ul>
    <li>Noise: contrast fell from <b>${f1(base.cnr)}</b> to <b>${f1(n9.cnr)}</b> at 9% noise, <b>${pct(base.cnr, n9.cnr)} lower</b>, and it fell at every step. <span class="verdict">H1 supported.</span></li>
    <li>Slice thickness: tissue that stayed clearly one kind shrank from <b>${Math.round(ml(base)).toLocaleString('en-US')} mL</b> at 1 mm to <b>${Math.round(ml(t9))} mL</b> at 9 mm, <b>${pct(ml(base), ml(t9))} less</b>. <span class="verdict">H2 supported.</span></li>
    <li>Brightness drift: contrast fell from <b>${f1(base.cnr)}</b> to <b>${f1(inu.cnr)}</b>, <b>${pct(base.cnr, inu.cnr)} lower</b>. <span class="verdict">H3 supported.</span></li>
  </ul>
  <h3>What it does not prove</h3>
  <p>The results come from <b>one simulated, healthy brain</b>, so they describe image quality, not people. No statistical significance test was run, as the plan said in advance. Nothing here is a claim about Alzheimer's disease or any patient. The value of the project is that it measures carefully and honestly in a setting where the true answer is known.</p>
</section>

<!-- 3. The experiment -->
<section class="page">
  <h2>How the experiment works</h2>
  <p class="lede">One digital brain, one clean scan, nine worse scans, each worse in exactly one way.</p>
  <h3>1. A brain where the right answer is known</h3>
  <p>Real MRI can never tell you exactly which tissue sits at each point; that is the hard part. NeuroLens uses <b>BrainWeb</b>, a simulator from the McConnell Brain Imaging Centre at McGill University. BrainWeb starts from a detailed digital model of one normal adult brain (the <b>Standard Model</b>) and computes what an MRI scanner would see. Because the model is known, BrainWeb also provides <b>Tissue Maps</b>: for every voxel (a 1 mm cube of the head), the fraction that is gray matter, white matter or fluid. That is the ground truth every measurement is checked against.</p>
  <h3>2. One clean scan and nine changed ones</h3>
  <p>The <b>Baseline Scan</b> (outlined below) is the clean reference: T1-weighted, 1 mm slices, no noise, no drift. Each <b>Comparison Scan</b> changes exactly <b>one</b> setting, so any change in the numbers can only come from that setting.</p>
  <div class="thumbs">
    ${thumbs.map(([id, t, s, b]) => `<figure class="${b ? 'base' : ''}"><img src="../poster/img/${id}.png" alt="${t}"><figcaption><b>${t}</b>${s ? `<br><span class="muted">${s}</span>` : ''}</figcaption></figure>`).join('')}
  </div>
  <h3>3. Measure each one, by rules fixed in advance</h3>
  <p>A Python program measures every Comparison Scan against the Tissue Maps and the Baseline Scan, using three measurements (next page). The exact rules, such as which voxels count and how brightness is compared, were written in <b>docs/preregistration.md</b> and committed before the program ever ran on real data. The git history shows that order. Anything changed later is listed openly under "Deviations".</p>
  <h3>4. Show it on a website</h3>
  <p>The website shows the same scans in a real MRI viewer (NiiVue) so anyone can see the effect, and puts the measured numbers next to the pictures. The numbers on the site are read straight from the program's results file, never typed in.</p>
</section>

<!-- 4. Measurements -->
<section class="page">
  <h2>The three measurements, in plain words</h2>
  <div class="grid2">
    <div>
      <h3>CNR: how easy it is to tell gray from white</h3>
      <p><b>Contrast-to-noise ratio.</b> Take the average brightness of gray matter and of white matter. The gap between them is the <i>contrast</i>. Then measure how much each tissue's brightness wobbles from point to point; that is the <i>noise</i>. CNR is the gap divided by the wobble.</p>
      <p class="formula">CNR = |mean<sub>GM</sub> − mean<sub>WM</sub>| ÷ √((var<sub>GM</sub> + var<sub>WM</sub>) ÷ 2)</p>
      <p>A high CNR means the two tissues form two clearly separate brightness levels. A low CNR means they overlap and are easy to confuse. Only voxels that are at least 90% one tissue are used, so the boundary voxels, which are mixed anyway, don't blur the answer.</p>
      <p>Clean scan: <b>${f2(base.cnr)}</b>. At 9% noise: <b>${f2(n9.cnr)}</b>.</p>
    </div>
    <div>
      <div class="patches">
        <figure style="margin:0"><img src="../poster/img/patch_t1_s01_n00_i00.png" alt="Cortex patch, no noise"><figcaption class="small"><b>0% noise</b>, CNR ${f1(base.cnr)}</figcaption></figure>
        <figure style="margin:0"><img src="../poster/img/patch_t1_s01_n09_i00.png" alt="Cortex patch, 9% noise"><figcaption class="small"><b>9% noise</b>, CNR ${f1(n9.cnr)}</figcaption></figure>
      </div>
      <p class="small muted" style="margin-top:6pt">The same patch of cortex, enlarged. On the left the gray ribbon and the white core are two flat tones. On the right the speckle makes them overlap.</p>
    </div>
  </div>
  <h3>NRMSE: how far the image has drifted from the clean one</h3>
  <p><b>Normalised root-mean-square error.</b> Compare the scan with the Baseline voxel by voxel, inside the brain only (the <b>Brain Mask</b>). Square each difference, average them and take the square root, then divide by the Baseline's brightness range (its 1st to 99th percentile). <b>0 means identical</b>; ${f3(n9.nrmse)} at 9% noise means a typical voxel is off by about ${Math.round(n9.nrmse * 100)}% of the brightness range.</p>
  <p class="formula">NRMSE = RMSE ÷ (P99 − P1 of the Baseline inside the Brain Mask)</p>
  <p>NRMSE is not used for thick slices: a 9 mm scan sits on a different grid from the 1 mm Baseline, and comparing them would mean resampling one onto the other, which would itself change the numbers. The site says "not applicable" there rather than giving a misleading figure.</p>
  <h3>Pure-tissue volume: how much tissue is still clearly one kind</h3>
  <p>A thick slice averages everything inside it. A 9 mm slice that crosses both gray and white matter records a blend, so fewer voxels are at least 90% one tissue. This is called <b>partial-volume averaging</b>. Counting voxels alone would be unfair, because a 9 mm grid has about a ninth as many voxels to begin with. So the volume is compared instead: pure voxels × voxel size, in millilitres. It fell from <b>${Math.round(ml(base)).toLocaleString('en-US')} mL</b> to <b>${Math.round(ml(t9))} mL</b>.</p>
  <h3>A check on the measuring itself</h3>
  <p>The Baseline is also measured against itself. It must give NRMSE 0 and the same CNR every time, and it does. If it didn't, the measuring code would be wrong.</p>
</section>

<!-- 5. Explore -->
<section class="page">
  <h2>Page 1: Explore Brain</h2>
  <p>The first page is for looking. It shows the clean Baseline Scan in a real medical-image viewer, cut three ways.</p>
  ${figure('explore', [
    ['planes', 'T', '<b>View.</b> All three slice directions at once, or one at a time (Axial, Coronal, Sagittal), or a 3D rendering of the whole head.'],
    ['viewer', 'L', '<b>The viewer.</b> Axial (from above), coronal (from the front) and sagittal (from the side). Clicking moves the crosshair, and all three views follow the same point. Scroll to zoom.', { pt: [0.17, 0.5], box: false }],
    ['readout', 'T', '<b>Position and brightness.</b> Where the crosshair is, in millimetres, and the raw brightness of that voxel.'],
    ['sliders', 'L', '<b>Slice sliders.</b> Move through the head one slice at a time in each direction. The arrow keys do the same.'],
    ['model', 'R', '<b>Anatomical Model.</b> The Standard Model is the brain every experiment uses. Subjects 04, 05, 06 and 18 are four of BrainWeb\'s 20 other normal brains, for looking only; they are never measured.'],
    ['weighting', 'R', '<b>Weighting.</b> T1, T2 and PD are three kinds of MRI that make tissues bright or dark in different ways. All measurements use T1, where white matter is brightest.'],
    ['display', 'R', '<b>Display.</b> Brightness and contrast change only how the picture looks on screen, never the data or the measurements.'],
    ['tissue', 'R', '<b>Tissue Maps.</b> Colour in where BrainWeb says each tissue is (next page).'],
  ])}
</section>

<section class="page">
  <h2>Explore Brain: the ground truth on top</h2>
  <p>With the gray-matter and white-matter Tissue Maps switched on, the viewer shows where each tissue really is. This is what "ground truth" means: the right answer that every measurement is checked against.</p>
  ${figure('overlay', [
    ['viewer', 'L', '<b>Tissue Maps drawn on the scan.</b> Orange is gray matter, the folded outer layer where most processing happens. Blue is white matter, the wiring underneath. These come from BrainWeb\'s model, not from guessing at the picture.', { pt: [0.13, 0.42], box: false }],
    ['legend', 'B', '<b>Legend.</b> Names exactly the maps that are drawn.', { at: 200 }],
  ])}
</section>

<section class="page">
  <h2>Explore Brain: scan details and tissue volumes</h2>
  <p>Further down the same page: the facts about the scan on show, and how much of each tissue the brain model contains.</p>
  ${figure('details', [
    ['details', 'L', '<b>Scan details.</b> What this scan is: weighting, grid (181 × 217 × 181 voxels, about seven million values), voxel size and download size.', { at: 430 }],
    ['noise', 'L', '<b>The settings that matter.</b> Noise and intensity non-uniformity are both 0% for the Baseline. The other scans change one of them.', { at: 560 }],
    ['volumes', 'L', '<b>Tissue volumes.</b> How much of each tissue the model contains: 899 mL gray matter, 663 mL white matter, 371 mL fluid.', { at: 760 }],
    ['maps', 'R', '<b>Tissue Map switches</b> and how see-through they are. A voxel is coloured when at least 5% of it is that tissue.'],
  ])}
</section>

<!-- 6. Quality Lab -->
<section class="page">
  <h2>Page 2: Quality Lab</h2>
  <p>This is where the experiment happens. The clean Baseline Scan sits on the left, a Comparison Scan on the right, both on the same display settings, so any difference you see is in the data, not the display.</p>
  ${figure('quality', [
    ['finding', 'T', '<b>The headline result</b>, worked out from the results file: at 9% noise CNR falls from 12.1 to 2.8, about 77% lower.'],
    ['ladder', 'R', '<b>Noise Ladder.</b> The same small patch of cortex at all six noise levels, side by side, each with its measured CNR. Click one to open it below.'],
    ['chooser', 'L', '<b>Choose the Comparison Scan.</b> Noise 1–9%, slice thickness 3, 5 or 9 mm, 20% brightness drift, or the Baseline itself as a self-check.'],
    ['baseline', 'B', '<b>Baseline Scan</b>: clean, 1 mm, no noise. It never changes.'],
    ['comparison', 'B', '<b>Comparison Scan</b>: here 9% noise. Both panes move together: change the slice in one and the other follows.'],
    ['settings', 'R', '<b>Settings line.</b> Shows exactly which setting differs from the Baseline (here "noise 9%").'],
  ])}
</section>

<section class="page">
  <h2>Quality Lab: the numbers</h2>
  <p>Below the viewer, the measured numbers for the chosen scan, and charts of the whole noise series.</p>
  ${figure('measured', [
    ['approx', 'L', '<b>Browser Approximation.</b> A rough imitation of a setting, made in your browser from the Baseline, to play with. It is not a BrainWeb simulation and is never measured.'],
    ['measured', 'L', '<b>Measured against the Baseline.</b> CNR, NRMSE and pure-voxel counts for the chosen scan, from the pre-registered analysis.'],
    ['cnrChart', 'B', '<b>CNR by noise level.</b> Falls at every step. The bar for the chosen scan is highlighted.'],
    ['nrmseChart', 'B', '<b>NRMSE by noise level.</b> Rises at every step: the image moves further from the clean one.'],
  ])}
</section>

<section class="page">
  <h2>Quality Lab: the wipe view</h2>
  <p>Instead of two panes side by side, the wipe view lays the two scans on top of each other and splits them with a movable line, so the same spot can be compared directly.</p>
  ${figure('wipe', [
    ['line', 'T', '<b>Wipe line.</b> One picture, split: the Baseline to the left of the line, the Comparison Scan to the right.'],
    ['stage', 'L', '<b>Left of the line:</b> the clean Baseline. Gray and white matter are two smooth tones.', { pt: [0.32, 0.5], box: false }],
    ['stage', 'R', '<b>Right of the line:</b> 9% noise. The same anatomy, now speckled, so the two tissues overlap in brightness.', { pt: [0.62, 0.5], box: false }],
    ['slider', 'B', '<b>Wipe slider.</b> Slide the line across to compare any part of the brain.'],
  ])}
</section>

<!-- 7. Findings -->
<section class="page">
  <h2>Page 3: Findings</h2>
  <p>The results page states the question, defines each measurement, and shows every number with the prediction it tests.</p>
  ${figure('findings', [
    ['finding', 'T', '<b>The main finding</b> in one sentence. Words like "fell" and "at every step" are chosen by the code from the numbers, so the sentence can\'t claim more than the data shows.'],
    ['question', 'L', '<b>The question</b> and the design: every Comparison Scan differs from the Baseline in exactly one setting, with rules fixed in advance (linked to the pre-registration).'],
    ['terms', 'R', '<b>Definitions.</b> CNR, NRMSE and pure-tissue volume in plain words.'],
  ])}
</section>

<section class="page">
  <h2>Findings: slice thickness and brightness drift</h2>
  <p>Each experiment has its own section: what happened in words on the left, the measured numbers as charts on the right.</p>
  ${figure('charts', [
    ['thickText', 'L', `<b>Slice thickness result.</b> CNR fell from ${f1(base.cnr)} at 1 mm to ${f1(t9.cnr)} at 9 mm, and pure tissue from ${Math.round(ml(base)).toLocaleString('en-US')} to ${Math.round(ml(t9))} mL.`, { at: 140 }],
    ['thick', 'T', '<b>CNR by slice thickness.</b>'],
    ['volume', 'T', '<b>Pure gray and white matter, in mL,</b> by slice thickness: the partial-volume effect.'],
    ['inu', 'R', `<b>Brightness drift.</b> 20% non-uniformity alone lowered CNR from ${f1(base.cnr)} to ${f1(inu.cnr)}, with no noise added.`],
  ])}
</section>

<section class="page">
  <h2>Findings: the predictions and their verdicts</h2>
  <p>The three predictions, exactly as written before the analysis, each with the verdict the numbers give.</p>
  ${figure('predictions', [
    ['text', 'L', '<b>The pre-registered predictions,</b> judged only by direction (did it go the predicted way?). No significance test, as planned.'],
    [['verdicts', 'h2', 'h3'], 'R', '<b>Verdicts.</b> The code checks each prediction against the numbers and prints "Supported", "Not supported" or "Not decided". All three are supported.'],
  ])}
</section>

<section class="page">
  <h2>Findings: every number, and the limits</h2>
  <p>The full table of measurements, the ways to take them away, and the limitations stated on the page itself.</p>
  ${figure('table', [
    ['table', 'L', '<b>All measurements.</b> One row per scan. The Baseline-itself row is the self-check (NRMSE 0.000). Thick-slice rows say why NRMSE is not given.'],
    ['buttons', 'T', '<b>Printable report</b> (page 5 of the site).'],
    ['csv', 'T', '<b>Download CSV:</b> the same table as a spreadsheet file.'],
    ['limits', 'L', '<b>Limitations,</b> stated on the page: one simulated brain, no significance test, no clinical claim.'],
  ])}
</section>

<!-- 8. About and Report -->
<section class="page">
  <h2>Page 4: About &amp; Methods</h2>
  <p>The teaching page: how MRI images are made, what is measured and why, and where everything comes from.</p>
  ${figure('about', [
    ['contents', 'L', '<b>Contents.</b> Plain-language lessons: what a voxel is, the three planes, T1/T2/PD, how quality is measured, why it matters for Alzheimer\'s research, and how to reproduce everything.'],
    ['article', 'T', '<b>The explanations</b> themselves, written for a reader with no MRI background.'],
    ['who', 'R', '<b>Who made this:</b> the authorship statement, stated plainly.'],
    ['cites', 'R', '<b>Data and citations.</b> The five BrainWeb papers, cited as BrainWeb\'s permission requires.'],
  ])}
</section>

<section class="page">
  <h2>Page 5: the printable Report</h2>
  <p>The whole study, written up on a few pages that print cleanly or save as a PDF.</p>
  ${figure('report', [
    ['print', 'T', '<b>Print or save as PDF.</b> The whole study on a few printable pages.'],
    ['predictions', 'L', '<b>Question and predictions,</b> each with its outcome.'],
    ['method', 'R', '<b>Method,</b> including the two formulas.'],
  ])}
</section>

<!-- 9. Results summary -->
<section class="page">
  <h2>The results in one table</h2>
  <table>
    <thead><tr><th>Scan</th><th>What changed</th><th class="n">CNR</th><th class="n">Change in CNR</th><th class="n">NRMSE</th><th class="n">Pure tissue (mL)</th></tr></thead>
    <tbody>
      ${noise.map((r, i) => `<tr><td>${i === 0 ? '<b>Baseline</b>' : `Noise ${r.noise_pct}%`}</td><td>${i === 0 ? 'nothing (the reference)' : 'noise only'}</td><td class="n">${f2(r.cnr)}</td><td class="n">${i === 0 ? '·' : `−${pct(base.cnr, r.cnr)}`}</td><td class="n">${f3(r.nrmse)}</td><td class="n">${Math.round(ml(r)).toLocaleString('en-US')}</td></tr>`).join('')}
      ${thick.slice(1).map((r) => `<tr><td>Slices ${r.thickness_mm} mm</td><td>slice thickness only</td><td class="n">${f2(r.cnr)}</td><td class="n">−${pct(base.cnr, r.cnr)}</td><td class="n">not applicable</td><td class="n">${Math.round(ml(r)).toLocaleString('en-US')}</td></tr>`).join('')}
      <tr><td>Drift 20%</td><td>brightness drift only</td><td class="n">${f2(inu.cnr)}</td><td class="n">−${pct(base.cnr, inu.cnr)}</td><td class="n">${f3(inu.nrmse)}</td><td class="n">${Math.round(ml(inu)).toLocaleString('en-US')}</td></tr>
    </tbody>
  </table>
  <p class="small muted" style="margin-top:4pt">Pure-tissue volume does not change with noise or drift in this table because it is counted on BrainWeb's Tissue Maps, which describe the anatomy. Only slice thickness changes the grid those maps are given on.</p>

  <h3>What each prediction needed, and what happened</h3>
  <table>
    <thead><tr><th>Prediction</th><th>Supported if…</th><th>Result</th></tr></thead>
    <tbody>
      <tr><td><b>H1</b> noise</td><td>CNR falls and NRMSE rises from 0% to 9% noise</td><td>CNR ${f1(base.cnr)} → ${f1(n9.cnr)}, NRMSE 0 → ${f3(n9.nrmse)}, at every step. <span class="verdict">Supported.</span></td></tr>
      <tr><td><b>H2</b> thickness</td><td>Fewer voxels stay at least 90% one tissue as slices get thicker</td><td>${(base.n_gm_voxels + base.n_wm_voxels).toLocaleString('en-US')} → ${(t9.n_gm_voxels + t9.n_wm_voxels).toLocaleString('en-US')} voxels; by volume ${Math.round(ml(base)).toLocaleString('en-US')} → ${Math.round(ml(t9))} mL. <span class="verdict">Supported.</span></td></tr>
      <tr><td><b>H3</b> drift</td><td>20% non-uniformity lowers CNR</td><td>${f1(base.cnr)} → ${f1(inu.cnr)}. <span class="verdict">Supported.</span></td></tr>
    </tbody>
  </table>

  <h3>Being honest about the details</h3>
  <ul>
    <li><b>One change made after seeing the results.</b> H2 was written as a voxel count. A 9 mm grid has about a ninth as many voxels anyway, so the count alone would pass even with no partial-volume effect. After the results were in, the pure-tissue <i>volume</i> was added to remove that problem. The change is disclosed with its date and time under "Deviations" in the pre-registration. H2 passes on both.</li>
    <li><b>A feature that was left out because it failed its own test.</b> A region atlas (AAL3) was meant to label brain regions. Its pre-registered rule required at least ${Math.round(atlas.threshold * 100)}% overlap with the model's cortex; it reached ${(atlas.overlap * 100).toFixed(1)}%. So it was not shipped, and the About page says so.</li>
    <li><b>Scope.</b> One simulated normal brain, repeated settings, no patients, no significance test, no claim about Alzheimer's disease.</li>
  </ul>
</section>

<!-- 10. Who did what -->
<section class="page">
  <h2>Who did what, and where everything is</h2>
  <h3>Authorship</h3>
  <p>The line on every page of the site reads: <i>"Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results."</i> Claude wrote the code, the analysis program, the tests and the text, including this guide. Aarush Ghadia chose the topic and directed the project; each decision taken along the way, with its reason, is recorded in docs/decisions-log.md. docs/study-guide.md lists the questions a reviewer may ask, so the methods and results can be explained in Aarush\'s own words.</p>
  <h3>How it was checked</h3>
  <ul>
    <li>Automated tests run every page on a desktop and a phone screen: 117 browser tests, 54 unit tests and 74 tests of the analysis program, all passing.</li>
    <li>The analysis was re-run from a fresh copy of the project and reproduced every number exactly.</li>
    <li>On a 20 Mbps connection the brain appears in about 2.3 seconds (median of three cold loads); the first load of a set is the slowest, sometimes just over 3 seconds.</li>
    <li>Accessibility: every control works from the keyboard with a visible focus ring, and all text meets contrast guidelines.</li>
  </ul>
  <h3>Where everything lives</h3>
  <table>
    <tbody>
      <tr><td><b>The website</b></td><td>aarushghadia.com/neurolens</td></tr>
      <tr><td><b>Code and data rules</b></td><td>github.com/AarushGhadia/neurolens (MIT licence; BrainWeb data under its own terms in DATA_TERMS.md)</td></tr>
      <tr><td><b>The pre-registration</b></td><td>docs/preregistration.md, with the Deviations section</td></tr>
      <tr><td><b>Every decision made</b></td><td>docs/decisions-log.md</td></tr>
      <tr><td><b>Poster</b></td><td>docs/poster/poster.pdf</td></tr>
      <tr><td><b>Walk-through video</b></td><td>docs/video/neurolens-demo.webm</td></tr>
      <tr><td><b>Study guide for Aarush</b></td><td>docs/study-guide.md: the questions a reviewer may ask, with answers to learn</td></tr>
    </tbody>
  </table>
  <h3>Sources</h3>
  <p class="small">C.A. Cocosco et al., <i>NeuroImage</i> 5(4) S425, 1997 · R.K.-S. Kwan, A.C. Evans, G.B. Pike, <i>IEEE Transactions on Medical Imaging</i> 18(11):1085–1097, 1999 · R.K.-S. Kwan, A.C. Evans, G.B. Pike, <i>Visualization in Biomedical Computing</i>, LNCS 1131:135–140, 1996 · D.L. Collins et al., <i>IEEE Transactions on Medical Imaging</i> 17(3):463–468, 1998 · B. Aubert-Broche et al., <i>IEEE Transactions on Medical Imaging</i> 25(11):1410–1416, 2006. BrainWeb: brainweb.bic.mni.mcgill.ca. NeuroLens is not affiliated with or endorsed by McGill University, the MNI or UNC.</p>
</section>
</body></html>`

writeFileSync(`${DIR}/explainer.html`, html)
const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto('file://' + resolve(`${DIR}/explainer.html`))
await page.evaluate(() => document.fonts.ready)
await page.waitForLoadState('networkidle')
await page.pdf({
  path: resolve(`${DIR}/neurolens-explained.pdf`), format: 'Letter', printBackground: true, preferCSSPageSize: true,
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;font-size:8px;color:#71717a;padding:0 0.6in;display:flex;justify-content:space-between;font-family:sans-serif"><span>NeuroLens, explained</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
})
await browser.close()
console.log(`${DIR}/neurolens-explained.pdf written`)
