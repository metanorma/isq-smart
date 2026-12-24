import { expect, test } from '@playwright/test'

test('home scroll-reveal content becomes visible', async ({ page }) => {
  await page.goto('')
  const section = page.locator('.scroll-reveal').first()
  await section.scrollIntoViewIfNeeded()
  await expect.poll(async () => section.evaluate(el => getComputedStyle(el).opacity)).toBe('1')
})

test('reduced motion keeps scroll-reveal content visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('')
  const section = page.locator('.scroll-reveal').first()
  await expect.poll(async () => section.evaluate(el => getComputedStyle(el).opacity)).toBe('1')
})

test('search opens, selects a result, and restores focus on close', async ({ page }) => {
  await page.goto('')
  const trigger = page.locator('#search-trigger')
  await trigger.click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const input = dialog.getByRole('combobox')
  await expect(input).toBeFocused()
  await input.fill('mass')
  await expect(dialog.getByRole('option').first()).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('mobile navigation opens and labels translate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.click()
  const nav = page.locator('#mobile-nav-menu')
  await expect(nav).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Quantities' })).toBeVisible()

  const language = page.getByRole('button', { name: 'Language' })
  await language.click()
  await page.getByRole('menuitemradio', { name: /Français/ }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(nav.getByRole('link', { name: 'Grandeurs', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible()
})

test('unit filter narrows the quantity list', async ({ page }) => {
  await page.goto('units/metre/')
  const items = page.locator('.quantity-item')
  const initial = await items.count()
  expect(initial).toBeGreaterThan(1)
  await page.locator('#unit-filter').fill('wavelength')
  await expect.poll(async () => items.evaluateAll(list => list.filter(el => (el as HTMLElement).style.display !== 'none').length)).toBeLessThan(initial)
})

test('entry keyboard shortcuts navigate previous, next and back to part', async ({ page }) => {
  await page.goto('quantities/part-4/t4-1/')
  await expect(page.locator('h1')).toBeVisible()
  await page.keyboard.press('j')
  await page.waitForURL(/\/quantities\/part-4\/t4-2\/?$/)
  await page.keyboard.press('k')
  await page.waitForURL(/\/quantities\/part-4\/t4-1\/?$/)
  await page.keyboard.press('Escape')
  await page.waitForURL(/\/quantities\/part-4\/?$/)
})

test('search command shortcut opens the dialog and Enter opens the first result', async ({ page }) => {
  await page.goto('')
  await page.keyboard.press('Control+k')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const input = dialog.getByRole('combobox')
  await input.fill('mass')
  await expect(dialog.getByRole('option').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/(quantities|math)\/part-/)
})
