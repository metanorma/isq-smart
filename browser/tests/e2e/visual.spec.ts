import { expect, test } from '@playwright/test'

const PAGES = [
  { name: 'home', path: '' },
  { name: 'quantities', path: 'quantities/' },
  { name: 'entry-fr', path: 'fr/quantities/part-4/t4-1/' },
  { name: 'units', path: 'units/' },
  { name: 'dimensions', path: 'dimensions/' },
]

for (const { name, path } of PAGES) {
  test(`visual snapshot: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => {
      localStorage.setItem('theme', 'light')
      localStorage.setItem('search-hint-seen', '1')
    })
    await page.goto(path)
    await expect(page.locator('h1').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await expect(page).toHaveScreenshot(`${name}.png`, {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.03,
      threshold: 0.2,
    })
  })
}
