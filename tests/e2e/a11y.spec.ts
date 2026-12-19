import { expect, test } from '@playwright/test'

// AC-16: keyboard paths, visible focus, text contrast >= 4.5:1.
const ROUTES = ['explore', 'quality', 'findings', 'about', 'report']

test('the skip link moves focus to the page content without leaving the page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard test')
  await page.goto('#/findings')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Findings')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/findings$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Findings')
  await expect(page.locator('main')).toBeFocused()
})

for (const route of ROUTES) {
  test(`#/${route}: every focusable control shows a visible focus ring when reached by Tab`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'keyboard test')
    await page.goto(`#/${route}`)
    await expect(page.locator('main h1')).toBeVisible()
    const missing: string[] = []
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return null
        // The ring may be drawn on the element, or on a sibling label span (.tab:has(input:focus-visible) span).
        const ring = (e: Element) => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 }
        const shown = ring(el) || [...(el.parentElement?.querySelectorAll('span') ?? [])].some(ring)
        return { name: `${el.tagName.toLowerCase()} ${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30)}`, shown }
      })
      if (!r) break
      if (!r.shown) missing.push(r.name)
    }
    expect(missing).toEqual([])
  })

  test(`#/${route}: visible text has contrast of at least 4.5:1`, async ({ page }) => {
    await page.goto(`#/${route}`)
    await expect(page.locator('main h1')).toBeVisible()
    await page.waitForTimeout(500)
    const low = await page.evaluate(() => {
      const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number)
      const lum = ([r, g, b]: number[]) => {
        const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
      }
      const bgOf = (el: Element | null): number[] => {
        for (let e = el; e; e = e.parentElement) {
          const c = rgb(getComputedStyle(e).backgroundColor)
          if (c.length >= 3 && (c[3] ?? 1) > 0.5) return c
        }
        return rgb(getComputedStyle(document.body).backgroundColor)
      }
      const out: string[] = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement
        if (!el || !n.textContent?.trim()) continue
        const s = getComputedStyle(el)
        const box = el.getBoundingClientRect()
        if (s.visibility === 'hidden' || s.display === 'none' || box.width === 0 || el.closest('[aria-hidden="true"], .skip, canvas')) continue
        if ((el as HTMLInputElement).disabled || el.closest('[aria-disabled="true"], :disabled')) continue // WCAG exempts inactive controls
        const fg = rgb(s.color), bg = bgOf(el)
        const alpha = fg[3] ?? 1
        const mix = fg.slice(0, 3).map((v, i) => v * alpha + bg[i] * (1 - alpha)) as number[]
        const [a, b] = [lum(mix), lum(bg)].sort((x, y) => y - x)
        const ratio = (a + 0.05) / (b + 0.05)
        const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700)
        if (ratio < (large ? 3 : 4.5)) out.push(`${ratio.toFixed(2)} "${n.textContent.trim().slice(0, 40)}" (${s.color} on rgb(${bg.slice(0, 3).join(',')}))`)
      }
      return [...new Set(out)]
    })
    expect(low).toEqual([])
  })
}
