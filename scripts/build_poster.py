"""Write docs/poster/poster.html, NeuroLens's one-page poster, from results/metrics.json.

No number on the poster is typed by hand: every figure and chart point comes from the results files.
Pictures come from scripts/build_poster_images.py. Print with: node scripts/print_poster.mjs
Usage: .venv/bin/python scripts/build_poster.py
"""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "poster" / "poster.html"
rows = {r["asset_id"]: r for r in json.loads((ROOT / "results" / "metrics.json").read_text())}
atlas = json.loads((ROOT / "results" / "atlas_gate.json").read_text())
vol = json.loads((ROOT / "results" / "tissue_volumes.json").read_text())

NOISE = ["t1_s01_n00_i00", "t1_s01_n01_i00", "t1_s01_n03_i00", "t1_s01_n05_i00", "t1_s01_n07_i00", "t1_s01_n09_i00"]
THICK = ["t1_s01_n00_i00", "t1_s03_n00_i00", "t1_s05_n00_i00", "t1_s09_n00_i00"]
BASE, INU = "t1_s01_n00_i00", "t1_s01_n00_i20"


def cnr(i, d=2):
    return f"{rows[i]['cnr']:.{d}f}"


def settings(i):
    r = rows[i]
    return f"{r['thickness_mm']} mm · noise {r['noise_pct']}% · INU {r['inu_pct']}%"


def stamp(i):
    """The one setting that differs from the Baseline Scan (or 'Baseline')."""
    r = rows[i]
    if r["thickness_mm"] != 1:
        return f"{r['thickness_mm']} mm slices"
    if r["inu_pct"]:
        return f"INU {r['inu_pct']}%"
    return f"Noise {r['noise_pct']}%" if r["noise_pct"] else "Baseline"


def chart(ids, key, label, unit_fmt, x_of, x_label, width=480, height=300):
    """A small SVG line chart: every point plotted and labelled with its value; linear axes from 0 (R4)."""
    pad_l, pad_r, pad_t, pad_b = 24, 32, 44, 64
    xs = [x_of(rows[i]) for i in ids]
    ys = [rows[i][key] for i in ids]
    xmax, ymax = max(xs), max(ys) * 1.12
    px = lambda x: pad_l + (width - pad_l - pad_r) * (x / xmax)                      # noqa: E731
    py = lambda y: pad_t + (height - pad_t - pad_b) * (1 - y / ymax)                  # noqa: E731
    pts = " ".join(f"{px(x):.1f},{py(y):.1f}" for x, y in zip(xs, ys))
    out = [f'<svg viewBox="0 0 {width} {height}" role="img" aria-label="{html.escape(label)}" class="chart">',
           f'<polyline points="{pts}" fill="none" stroke="currentColor" stroke-width="3" />']
    for x, y in zip(xs, ys):
        out.append(f'<circle cx="{px(x):.1f}" cy="{py(y):.1f}" r="6" fill="currentColor" />')
        out.append(f'<text x="{px(x):.1f}" y="{py(y) - 16:.1f}" text-anchor="middle" class="v">{unit_fmt(y)}</text>')
        out.append(f'<text x="{px(x):.1f}" y="{height - pad_b + 32}" text-anchor="middle" class="x">{x:g}</text>')
    out.append(f'<text x="{width / 2:.0f}" y="{height - 6}" text-anchor="middle" class="x">{html.escape(x_label)}</text>')
    out.append("</svg>")
    return "\n".join(out)


def frame(i, src, title, stamp, value):
    return (f'<li class="frame reveal" data-frame="{i}"><figure>'
            f'<img src="img/{src}.png" width="520" height="520" alt="{html.escape(title)}" loading="lazy" />'
            f'<figcaption><span>{html.escape(stamp)}</span><b>{html.escape(value)}</b></figcaption></figure></li>')


frames = [frame(i, i, f"Axial slice, T1, {settings(i)}", stamp(i), f"CNR {cnr(i, 1)}") for i in NOISE + THICK[1:] + [INU]]
frames.append(frame("gmwm", "tissue_overlay", "The Baseline Scan with BrainWeb's gray matter (orange) and white matter (blue) Tissue Maps",
                    "Gray and white matter", "Truth"))
frames.append(frame("labels", "tissue_labels", "BrainWeb's Discrete Tissue Map: fluid (teal), gray matter (orange), white matter (blue)",
                    "All tissues", "Truth"))


def ledger_row(target, whole_frac, caption):
    whole, _, frac = whole_frac.partition(".")
    return (f'<li tabindex="0" class="reveal" data-for="{target}"><span class="w">{whole}</span>'
            f'<span class="d">{"." + frac if frac else ""}</span><span class="c">{caption}</span></li>')


drop = 100 * (1 - rows["t1_s01_n09_i00"]["cnr"] / rows[BASE]["cnr"])
ledger = "\n".join([
    ledger_row(BASE, cnr(BASE), "CNR of the clean Baseline Scan: gray and white matter are easy to tell apart."),
    ledger_row("t1_s01_n09_i00", cnr("t1_s01_n09_i00"), f"CNR at 9% noise, {drop:.0f}% lower than the Baseline."),
    ledger_row("t1_s01_n09_i00", f"{rows['t1_s01_n09_i00']['nrmse']:.3f}", "NRMSE at 9% noise: the typical voxel error, as a share of the Baseline's range."),
    ledger_row("t1_s09_n00_i00", cnr("t1_s09_n00_i00"), "CNR with 9 mm slices: each voxel mixes tissues (partial volume)."),
    ledger_row(INU, cnr(INU), "CNR with 20% intensity non-uniformity, even with no noise at all."),
])

pure1 = rows[BASE]["n_gm_voxels"] + rows[BASE]["n_wm_voxels"]
pure9 = rows["t1_s09_n00_i00"]["n_gm_voxels"] + rows["t1_s09_n00_i00"]["n_wm_voxels"]
# Pure gray and white matter volume (mL): a 9 mm grid has about a ninth as many voxels, so counts alone overstate the drop.
ml1 = pure1 * rows[BASE]["thickness_mm"] / 1000
ml9 = pure9 * rows["t1_s09_n00_i00"]["thickness_mm"] / 1000
noise_ok = all(rows[a]["cnr"] > rows[b]["cnr"] for a, b in zip(NOISE, NOISE[1:])) and \
    all(rows[a]["nrmse"] < rows[b]["nrmse"] for a, b in zip(NOISE, NOISE[1:]))
verdicts = [
    ("H1 noise", "Supported" if noise_ok else "Not supported", "CNR fell and NRMSE rose at every step from 0% to 9%."),
    ("H2 thickness", "Supported" if ml9 < ml1 else "Not supported",
     f"Pure gray and white matter fell from {ml1:,.0f} mL at 1 mm to {ml9:,.0f} mL at 9 mm, {100 * (1 - ml9 / ml1):.0f}% less (judged by volume, a choice made after the results; see Deviations). CNR fell too; its direction was not predicted."),
    ("H3 non-uniformity", "Supported" if rows[INU]["cnr"] < rows[BASE]["cnr"] else "Not supported",
     f"20% non-uniformity lowered CNR from {cnr(BASE, 1)} to {cnr(INU, 1)}."),
]

highlight_css = "\n".join(
    f'body:has(.ledger [data-for="{i}"]:is(:hover, :focus-visible)) .frame[data-frame="{i}"] {{ opacity: 1; outline: 4px solid var(--accent); outline-offset: 4px; }}'
    for i in {BASE, "t1_s01_n09_i00", "t1_s09_n00_i00", INU})

CITES = [
    "BrainWeb: Simulated Brain Database, brainweb.bic.mni.mcgill.ca",
    "Cocosco, Kollokian, Kwan, Evans · <i>NeuroImage</i> 5(4) S425, 1997",
    "Kwan, Evans, Pike · <i>IEEE Transactions on Medical Imaging</i> 18(11):1085–1097, 1999",
    "Kwan, Evans, Pike · <i>Visualization in Biomedical Computing</i>, LNCS 1131:135–140, 1996",
    "Collins, Zijdenbos, Kollokian, Sled, Kabani, Holmes, Evans · <i>IEEE TMI</i> 17(3):463–468, 1998",
    "Aubert-Broche, Griffin, Pike, Evans, Collins · <i>IEEE TMI</i> 25(11):1410–1416, 2006",
]

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>NeuroLens poster: how scan settings change a brain MRI</title>
<!-- Generated by scripts/build_poster.py from results/metrics.json. Do not edit by hand. -->
<style>
@font-face {{ font-family: "Public Sans"; font-weight: 400; font-display: swap; src: url("fonts/public-sans-latin-400-normal.woff2") format("woff2"); }}
@font-face {{ font-family: "Public Sans"; font-weight: 500; font-display: swap; src: url("fonts/public-sans-latin-500-normal.woff2") format("woff2"); }}
@font-face {{ font-family: "Public Sans"; font-weight: 600; font-display: swap; src: url("fonts/public-sans-latin-600-normal.woff2") format("woff2"); }}
@font-face {{ font-family: "Public Sans"; font-weight: 700; font-display: swap; src: url("fonts/public-sans-latin-700-normal.woff2") format("woff2"); }}
:root {{
  /* The app's ink and accent; the ground is the subject's own: a pale lightbox with a black film sheet on it. */
  --lightbox: #dcdde0; --lightbox-ink: #131217; --lightbox-soft: #4d4f55;
  --film: #131217; --film-ink: #ffffff; --film-soft: #a3a5ab;
  --paper: #f2f2f3; --accent: #4a8ad6; --accent-ink: #8db4ff;
  --m: clamp(16px, 3vw, 40px);
  --s-xl: clamp(34px, 7vw, 104px); --s-l: clamp(26px, 2.6vw, 38px); --s-m: 20px; --s-s: 16px; --s-xs: 14px;
  --ease: cubic-bezier(.2, .7, .2, 1);
}}
* {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0; background: var(--lightbox); color: var(--lightbox-ink); font: 400 var(--s-s)/1.55 "Public Sans", system-ui, sans-serif;
  font-variant-numeric: tabular-nums lining-nums; -webkit-font-smoothing: antialiased; }}
a {{ color: inherit; text-underline-offset: 3px; transition: color .2s var(--ease); }}
a:hover {{ color: var(--accent); }}
:focus-visible {{ outline: 3px solid var(--accent); outline-offset: 3px; }}
h1, h2, h3 {{ margin: 0; font-weight: 600; letter-spacing: -0.02em; text-wrap: balance; }}
p {{ margin: 0; max-width: 62ch; }}
.btn {{ display: inline-flex; align-items: center; min-height: 48px; padding: 0 24px; margin-top: 32px; background: var(--paper); color: var(--film);
  font-weight: 600; text-decoration: none; transition: background-color .2s var(--ease), transform .2s var(--ease); }}
.btn:hover {{ background: #ffffff; color: var(--film); }}
.btn:active {{ transform: translateY(1px); }}
main {{ padding: var(--m); display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--m); }}

/* The film sheet: every dark panel is a piece of the same film. */
.film {{ background: var(--film); color: var(--film-ink); padding: clamp(24px, 4vw, 64px); }}
.film .soft {{ color: var(--film-soft); }}

.hero {{ display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px; align-items: center; }}
.hero-text {{ grid-column: 1 / 8; }}
.hero-figure {{ grid-column: 8 / 13; margin: 0; }}
.hero-figure img {{ display: block; width: 100%; height: auto; }}
.hero-figure figcaption {{ display: flex; justify-content: space-between; margin-top: 12px; }}
.head {{ display: flex; justify-content: space-between; align-items: baseline; gap: 16px; font-size: var(--s-s); margin-bottom: clamp(40px, 7vw, 120px); }}
.head .mark {{ font-weight: 700; font-size: var(--s-m); }}
h1 {{ font-size: clamp(34px, 5.6vw, 84px); line-height: 1.0; letter-spacing: -0.04em; }}
.lede {{ font-size: var(--s-m); margin-top: 32px; }}
.byline {{ margin-top: 16px; }}
.facts {{ display: flex; justify-content: space-between; flex-wrap: wrap; gap: 32px; margin: clamp(48px, 7vw, 120px) 0 0; }}
.facts div {{ flex: 1 1 200px; max-width: 290px; }}
.facts dt {{ font-size: var(--s-l); font-weight: 500; line-height: 1.1; }}
.facts dd {{ margin: 8px 0 0; font-size: var(--s-xs); }}

.sheet-head {{ display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px; align-items: end; margin-bottom: 40px; }}
.sheet-head h2 {{ grid-column: 1 / 7; font-size: var(--s-l); }}
.sheet-head p {{ grid-column: 8 / 13; }}
.frames {{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }}
.frame {{ transition: opacity .24s var(--ease), outline-color .24s var(--ease); }}
.frame figure {{ margin: 0; position: relative; background: #000; }}
.frame img {{ display: block; width: 100%; height: auto; }}
.frame figcaption {{ position: absolute; inset: auto 0 0 0; display: flex; justify-content: space-between; gap: 8px; padding: 10px 12px;
  font-size: var(--s-xs); line-height: 1.3; background: rgba(0, 0, 0, .72); }}
.frame figcaption b {{ font-weight: 600; white-space: nowrap; }}
body:has(.ledger [data-for]:is(:hover, :focus-visible)) .frame {{ opacity: .3; }}
{highlight_css}

.results {{ display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px; align-items: start; }}
.results > h2 {{ grid-column: 1 / 6; font-size: var(--s-l); line-height: 1.15; align-self: center; }}
.results > h2 span {{ color: var(--lightbox-soft); display: block; }}
.ledger {{ grid-column: 6 / 13; list-style: none; margin: 0; padding: 0; display: grid; gap: 20px; }}
.ledger li {{ display: grid; grid-template-columns: 2.3ch 3.7ch 1fr; column-gap: 0; align-items: baseline; cursor: default; padding: 4px 8px; margin: 0 -8px;
  font-size: clamp(48px, 6.4vw, 96px); transition: background-color .2s var(--ease); }}
.ledger li:hover, .ledger li:focus-visible {{ background: #cfd0d4; }}
.ledger .w, .ledger .d {{ line-height: 1; font-weight: 500; }}
.ledger .w {{ text-align: right; }}
.ledger .c {{ font-size: var(--s-s); padding-left: 24px; }}
.hint {{ grid-column: 6 / 13; color: var(--lightbox-soft); }}

.charts {{ display: grid; grid-template-columns: 1fr 1fr; gap: clamp(32px, 4vw, 64px); }}
.charts .verdicts {{ grid-column: 1 / -1; grid-template-columns: repeat(3, 1fr); gap: 32px; }}
.charts h3 {{ font-size: var(--s-m); font-weight: 600; margin-bottom: 8px; }}
.chart {{ width: 100%; height: auto; color: var(--film-ink); overflow: visible; }}
.chart text {{ fill: var(--film-ink); font: 500 20px "Public Sans", sans-serif; }}
.chart text.x {{ fill: var(--film-soft); font-weight: 400; }}
.verdicts {{ list-style: none; padding: 0; margin: 0; display: grid; gap: 20px; }}
.verdicts b {{ display: block; font-size: var(--s-m); }}

.method {{ display: grid; gap: 32px; }}
.method h2 {{ font-size: var(--s-l); }}
.moments {{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 32px; align-items: start; }}
.moments h3 {{ font-size: 18px; font-weight: 700; letter-spacing: 0; }}
.moments p {{ margin-top: 8px; color: var(--lightbox-soft); }}
.moments img {{ display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; margin-top: var(--gap-top); background: #000; }}
.moments li:nth-child(1) {{ --gap-top: 96px; }} .moments li:nth-child(2) {{ --gap-top: 40px; }}
.moments li:nth-child(3) {{ --gap-top: 128px; }} .moments li:nth-child(4) {{ --gap-top: 72px; }}

.cites {{ background: var(--film); overflow: hidden; height: clamp(520px, 52vw, 700px); display: flex; justify-content: center; padding-top: 72px; }}
.card {{ background: var(--paper); color: var(--lightbox-ink); width: min(1000px, 92%); aspect-ratio: 5 / 7; transform: rotate(-1.2deg); padding: clamp(28px, 4vw, 56px); text-align: center; }}
.card h2 {{ font-size: var(--s-l); margin-bottom: 24px; }}
.card ol {{ list-style: none; margin: 0; padding: 0; font-size: var(--s-m); line-height: 1.7; }}
.card p {{ margin-top: 24px; color: var(--lightbox-soft); }}

.back {{ margin: 0 clamp(0px, 6vw, 120px); padding-top: 40px;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='41'%3E%3Ccircle cx='40' cy='41' r='40' fill='%23f2f2f3'/%3E%3C/svg%3E") 0 0 / 80px 41px repeat-x; }}
.back-body {{ background: var(--paper); padding: 56px clamp(24px, 4vw, 64px) 32px; }}
.back-grid {{ display: grid; grid-template-columns: 1.3fr 1fr; gap: clamp(32px, 5vw, 96px); }}
.back h2 {{ font-size: var(--s-l); margin-bottom: 16px; }}
.back ul {{ margin: 0; padding-left: 20px; display: grid; gap: 10px; }}
.address {{ list-style: none; padding: 0 !important; font-size: 18px; gap: 12px !important; }}
.stamp {{ float: right; width: 96px; margin: 0 0 16px 16px; background: var(--paper); padding: 6px; }}
.stamp img {{ display: block; width: 100%; height: auto; }}
.imprint {{ margin-top: 48px; text-align: center; font-size: var(--s-xs); color: var(--lightbox-soft); }}

/* Motion: parts of each section rise in once as they enter; nothing stays hidden without script. */
.js .reveal {{ opacity: 0; transform: translateY(24px); transition: opacity .6s var(--ease), transform .6s var(--ease); transition-delay: calc(var(--i, 0) * 70ms); }}
.js .reveal.in {{ opacity: 1; transform: none; }}
@media (prefers-reduced-motion: reduce) {{ .js .reveal {{ opacity: 1; transform: none; transition: none; }} }}

@media (max-width: 900px) {{
  .hero, .sheet-head, .results {{ grid-template-columns: minmax(0, 1fr); }}
  .hero-text, .hero-figure {{ grid-column: 1 / -1; }}
  .hero-figure figcaption {{ flex-wrap: wrap; gap: 4px 16px; }}
  .charts .verdicts {{ grid-template-columns: 1fr; }}
  .frames {{ grid-template-columns: repeat(3, 1fr); }}
  .sheet-head h2, .sheet-head p, .results > h2, .ledger, .hint {{ grid-column: 1 / -1; }}
  .charts {{ grid-template-columns: 1fr; }}
  .moments {{ grid-template-columns: repeat(2, 1fr); }}
  .back-grid {{ grid-template-columns: 1fr; }}
}}
@media (max-width: 560px) {{
  .frames {{ grid-template-columns: repeat(2, 1fr); gap: 8px; }}
  .frame figcaption {{ flex-direction: column; gap: 2px; padding: 8px; }}
  .ledger li {{ grid-template-columns: 2.3ch 3.7ch; font-size: 15vw; }}
  .ledger .c {{ grid-column: 1 / -1; margin-top: 4px; padding-left: 0; }}
  .moments {{ grid-template-columns: 1fr; }}
  .moments li {{ --gap-top: 20px !important; }}
  .moments img {{ max-width: 320px; }}
  .head {{ flex-direction: column; }}
}}
@media print {{
  .js .reveal {{ opacity: 1; transform: none; transition: none; }}
  body {{ background: var(--lightbox); }}
}}
</style>
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<main>
  <header class="film" aria-labelledby="title">
    <div class="head"><span class="mark">NeuroLens</span><a href="https://aarushghadia.com/neurolens/">aarushghadia.com/neurolens</a></div>
    <div class="hero"><div class="hero-text">
    <h1 id="title" class="reveal">How scan settings change a brain MRI</h1>
    <p class="lede reveal" style="--i:1">NeuroLens measures what noise, thick slices and uneven brightness do to a simulated brain scan, checked against BrainWeb’s ground truth of where every tissue is.</p>
    <p class="byline soft reveal" style="--i:2">Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results.</p>
    <a class="btn reveal" style="--i:3" href="https://aarushghadia.com/neurolens/">Open NeuroLens</a>
    </div>
    <figure class="hero-figure reveal" style="--i:2"><img src="img/hero_split.png" width="900" height="900" alt="One axial slice of the simulated brain: the left half is the clean Baseline Scan, the right half the same slice at 9% noise" />
      <figcaption class="soft"><span>Baseline Scan · CNR {cnr(BASE, 1)}</span><span>9% noise · CNR {cnr("t1_s01_n09_i00", 1)}</span></figcaption></figure>
    </div>
    <dl class="facts">
      <div class="reveal" style="--i:3"><dt>1 brain</dt><dd class="soft">BrainWeb’s simulated normal adult brain, 181 × 217 × 181 voxels of 1 mm.</dd></div>
      <div class="reveal" style="--i:4"><dt>{len(rows)} Scans</dt><dd class="soft">The clean Baseline Scan and {len(rows) - 1} more, each changed in exactly one setting.</dd></div>
      <div class="reveal" style="--i:5"><dt>0 patients</dt><dd class="soft">Every image is simulated. No one was scanned.</dd></div>
      <div class="reveal" style="--i:6"><dt>Rules first</dt><dd class="soft">How to measure was committed to git before any real data was analysed.</dd></div>
    </dl>
  </header>

  <section class="film" aria-labelledby="sheet-title">
    <div class="sheet-head">
      <h2 id="sheet-title" class="reveal">Ten Scans of one brain</h2>
      <p class="soft reveal" style="--i:1">The same axial slice (z = 0 mm) of every Scan, on one display window, so a difference you see is in the data. Top row: noise from 0% to 9%. Bottom row: thicker slices, non-uniformity, and the ground truth.</p>
    </div>
    <ol class="frames">
      {"".join(frames)}
    </ol>
  </section>

  <section class="results" aria-labelledby="results-title">
    <h2 id="results-title" class="reveal"><span>One setting at a time,</span>what each one cost</h2>
    <ol class="ledger">
      {ledger}
    </ol>
    <p class="hint">Point at a figure to light up its Scan on the film above. CNR: contrast-to-noise ratio between gray and white matter (higher is clearer). NRMSE: error against the Baseline Scan (lower is closer).</p>
  </section>

  <section class="film charts" aria-labelledby="charts-title">
    <div>
      <h3 id="charts-title" class="reveal">CNR by noise level</h3>
      {chart(NOISE, "cnr", "CNR at noise 0, 1, 3, 5, 7 and 9 percent", lambda v: f"{v:.1f}", lambda r: r["noise_pct"], "noise (%)")}
    </div>
    <div>
      <h3 class="reveal">NRMSE by noise level</h3>
      {chart(NOISE, "nrmse", "NRMSE at noise 0, 1, 3, 5, 7 and 9 percent", lambda v: f"{v:.3f}", lambda r: r["noise_pct"], "noise (%)")}
    </div>
    <ul class="verdicts">
      {"".join(f'<li class="reveal" style="--i:{k}"><b>{h}: {v}</b><span class="soft">{t}</span></li>' for k, (h, v, t) in enumerate(verdicts))}
    </ul>
  </section>

  <section class="method" aria-labelledby="method-title">
    <h2 id="method-title" class="reveal">How it was measured</h2>
    <ol class="moments">
      <li class="reveal"><h3>First, a digital brain</h3><p>BrainWeb’s simulator makes each Scan from a model brain in which the tissue of every voxel is known.</p><img src="img/tissue_labels.png" width="520" height="520" alt="BrainWeb's Discrete Tissue Map, axial slice" loading="lazy" /></li>
      <li class="reveal" style="--i:1"><h3>Then, converted and checked</h3><p>Each file is converted from MINC to NIfTI, and its grid size, spacing and position are checked before anything is measured.</p><img src="img/tissue_overlay.png" width="520" height="520" alt="Gray and white matter Tissue Maps on the Baseline Scan" loading="lazy" /></li>
      <li class="reveal" style="--i:2"><h3>Rules written before data</h3><p>CNR uses voxels at least 90% one tissue. NRMSE is measured inside the Brain Mask. Both were fixed in advance.</p><img src="img/patch_t1_s01_n00_i00.png" width="384" height="480" alt="Close-up of cortex in the clean Baseline Scan" loading="lazy" /></li>
      <li class="reveal" style="--i:3"><h3>Last, measured and shown</h3><p>Numbers come from full-precision files. A fresh copy of the code reproduced every value exactly.</p><img src="img/patch_t1_s01_n09_i00.png" width="384" height="480" alt="The same cortex close-up at 9% noise" loading="lazy" /></li>
    </ol>
  </section>

  <section class="cites" aria-labelledby="cites-title">
    <div class="card">
      <h2 id="cites-title">Data and citations</h2>
      <ol>{"".join(f"<li>{c}</li>" for c in CITES)}</ol>
      <p>BrainWeb’s maintainers permitted hosting on 2026-12-18, with these references as the only condition. A brain-region atlas (AAL3) was tried and not shipped: {atlas['overlap'] * 100:.1f}% of its cortical voxels fell in gray or white matter, short of the {atlas['threshold'] * 100:.0f}% set in advance.</p>
    </div>
  </section>

  <footer class="back" aria-labelledby="back-title">
    <div class="back-body">
    <div class="back-grid">
      <div>
        <h2 id="back-title">Limits, stated plainly</h2>
        <ul>
          <li>One simulated normal brain is not a population. The noise levels are repeated conditions of one model, not independent subjects.</li>
          <li>There is no significance test and no clinical claim. Nothing here is about Alzheimer’s disease or any person.</li>
          <li>The tissue volumes stay fixed (gray matter {vol['gm']['ml']:.0f} mL, white matter {vol['wm']['ml']:.0f} mL, fluid {vol['csf']['ml']:.0f} mL) because noise changes the picture, not the anatomy.</li>
        </ul>
      </div>
      <div>
        <div class="stamp"><img src="img/t1_s01_n00_i00.png" width="520" height="520" alt="The clean Baseline Scan" loading="lazy" /></div>
        <h2>Explore it</h2>
        <ul class="address">
          <li><a href="https://aarushghadia.com/neurolens/">aarushghadia.com/neurolens</a></li>
          <li><a href="https://github.com/AarushGhadia/neurolens">github.com/AarushGhadia/neurolens</a></li>
          <li>Pre-registration: docs/preregistration.md</li>
          <li>Results: results/metrics.csv</li>
        </ul>
      </div>
    </div>
    <p class="imprint">Not affiliated with or endorsed by McGill University, the MNI or UNC. Code under the MIT License; data under DATA_TERMS.md.</p>
    </div>
  </footer>
</main>
<script>
  // Each part rises in once as it enters the window. Without script, everything is simply shown.
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {{ if (e.isIntersecting) {{ e.target.classList.add('in'); io.unobserve(e.target) }} }}), {{ threshold: 0.12 }})
  document.querySelectorAll('.reveal').forEach((el, n) => {{ if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', n % 6); io.observe(el) }})
  addEventListener('beforeprint', () => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in')))
</script>
</body>
</html>
"""
OUT.write_text(page)
print(f"wrote {OUT.relative_to(ROOT)}")
