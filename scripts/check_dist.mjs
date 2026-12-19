// Budget check on the production build (Task 17). Run after `npm run build`: node scripts/check_dist.mjs
// Fails if the Findings route loads more than 120 KB of gzipped JavaScript or any NiiVue chunk,
// if any display file is over 12 MB, or if any MINC file was copied into the build.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const DIST = 'dist'
const JS_BUDGET = 120 * 1024
const FILE_BUDGET = 12_000_000
const problems = []
const assets = join(DIST, 'assets')
const read = (f) => readFileSync(join(assets, f), 'utf8')

// Static imports of a chunk: import{..}from"./x.js" and import"./x.js" (not dynamic import("./x.js")).
const staticImports = (src) => [...src.matchAll(/(?:^|[;}\s])import\s*(?:[^"'`();]*?from\s*)?["'`]\.\/([^"'`]+\.js)["'`]/g)].map((m) => m[1])
function closure(roots) {
  const seen = new Set(), todo = [...roots]
  while (todo.length) {
    const f = todo.pop()
    if (seen.has(f)) continue
    seen.add(f)
    todo.push(...staticImports(read(f)))
  }
  return seen
}

const html = readFileSync(join(DIST, 'index.html'), 'utf8')
const entry = /src="\/neurolens\/assets\/([^"]+\.js)"/.exec(html)?.[1]
const findings = readdirSync(assets).find((f) => /^FindingsPage-.*\.js$/.test(f))
if (!entry || !findings) problems.push(`could not find the entry (${entry}) or the Findings chunk (${findings})`)
else {
  const route = closure([entry, findings])
  const gz = [...route].reduce((n, f) => n + gzipSync(readFileSync(join(assets, f))).length, 0)
  console.log(`Findings route: ${route.size} chunks, ${(gz / 1024).toFixed(1)} KB gzip (budget ${JS_BUDGET / 1024} KB)`)
  for (const f of route) console.log(`  ${f}`)
  if (gz > JS_BUDGET) problems.push(`Findings route is ${(gz / 1024).toFixed(1)} KB gzip, over ${JS_BUDGET / 1024} KB`)
  const niivue = [...route].filter((f) => /niivue|MriViewer/i.test(f) || /niivue/i.test(read(f)))
  if (niivue.length) problems.push(`Findings route pulls in NiiVue: ${niivue.join(', ')}`)
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}
const all = walk(DIST)
for (const p of all.filter((p) => p.startsWith(join(DIST, 'data')))) {
  const size = statSync(p).size
  if (size > FILE_BUDGET) problems.push(`${p} is ${(size / 1e6).toFixed(1)} MB, over 12 MB`)
}
for (const p of all.filter((p) => /\.mnc(\.gz)?$/i.test(p))) problems.push(`MINC file in the build: ${p}`)
const biggest = all.filter((p) => p.startsWith(join(DIST, 'data'))).map((p) => statSync(p).size).sort((a, b) => b - a)[0]
console.log(`${all.length} files in dist; largest data file ${(biggest / 1e6).toFixed(2)} MB`)

if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`)
  process.exit(1)
}
console.log('PASS dist budgets')
