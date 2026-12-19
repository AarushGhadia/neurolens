import { expect, test } from '@playwright/test'

/**
 * The live site sends a Content Security Policy for /neurolens/* (website netlify.toml). The preview server sends
 * the same one (vite.config.ts), so this walk through every page fails if the app needs anything the policy blocks.
 */
test('the Content Security Policy is sent and nothing in the app breaks it', async ({ page, isMobile }) => {
  const violations: string[] = []
  await page.exposeFunction('__cspViolation', (v: string) => violations.push(v))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { __cspViolation: (v: string) => void }).__cspViolation(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}:${e.columnNumber} ${location.hash}`))
  })
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()) })

  const res = await page.goto('#/explore')
  const headers = res!.headers()
  expect(headers['content-security-policy']).toContain("default-src 'self'")
  expect(headers['content-security-policy']).toContain("object-src 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')

  const viewer = page.locator('[data-viewer]').first()
  await expect(viewer).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
  await page.getByRole('checkbox', { name: 'Gray matter' }).check()
  await expect(viewer).toHaveAttribute('data-overlays', '1', { timeout: 60_000 })
  if (!isMobile) {
    await page.locator('.plane-tabs').getByText('3D', { exact: true }).click()
    await expect(viewer).toHaveAttribute('data-slice', 'render')
  }

  await page.goto('#/quality')
  await expect(page.locator('[data-viewer]').first()).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
  await page.getByRole('button', { name: 'Show approximation' }).click()
  await expect(page.getByText('Not measured: Browser Approximations')).toBeVisible({ timeout: 30_000 })

  for (const route of ['findings', 'about', 'report']) {
    await page.goto(`#/${route}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  await expect.poll(() => page.locator('img').evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).complete))).toBe(true)
  // One report is expected and harmless: cbor-x (a NiiVue dependency) probes `new Function('')` once when the
  // viewer's code loads, and when the policy blocks it, it never compiles its faster readers (cbor-x decode.js).
  // So 'unsafe-eval' stays out of the policy. Anything else is a real violation.
  const probe = /^script-src eval \S*\/MriViewer-[\w-]+\.js:/
  expect(violations.filter((v) => probe.test(v)).length).toBeLessThanOrEqual(2)   // Explore and Quality Lab
  expect(violations.filter((v) => !probe.test(v))).toEqual([])
})
