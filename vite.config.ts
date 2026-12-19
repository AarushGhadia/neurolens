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

export default defineConfig({
  base: '/neurolens/',
  plugins: [react(), rawDataFiles()],
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
