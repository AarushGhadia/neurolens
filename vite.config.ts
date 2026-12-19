/// <reference types="vitest/config" />
import { createReadStream, statSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * `vite preview` sends .nii.gz files with Content-Encoding: gzip, so the browser inflates them and a throttled
 * test counts the inflated bytes. The live site (Netlify, see Task 18 headers) sends them as they are, as
 * long-cached binary files that NiiVue inflates itself. Serve them the same way here so tests measure the real thing.
 */
function rawDataFiles(): Plugin {
  return {
    name: 'neurolens-raw-data',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = /^\/neurolens\/data\/([\w.-]+\.nii\.gz)$/.exec((req.url ?? '').split('?')[0])
        if (!m) return next()
        const file = join(server.config.build.outDir, 'data', m[1])
        let size: number
        try { size = statSync(file).size } catch { return next() }
        res.setHeader('Content-Type', 'application/octet-stream')
        res.setHeader('Content-Length', String(size))
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        createReadStream(file).pipe(res)
      })
    },
  }
}

/**
 * The Content Security Policy the live site sends for /neurolens/* (website repo, netlify.toml). Keep the two equal:
 * tests/e2e/csp.spec.ts runs the app under this copy. NiiVue starts a worker from a data: URL and draws Scans
 * warmed at startup from blob: URLs; React sets inline style attributes.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self' blob: data:",
  "connect-src 'self' blob: data:",
  "img-src 'self' blob: data:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

export default defineConfig({
  base: '/neurolens/',
  plugins: [react(), rawDataFiles()],
  build: { target: 'es2022', sourcemap: false },
  preview: { headers: { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff' } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
