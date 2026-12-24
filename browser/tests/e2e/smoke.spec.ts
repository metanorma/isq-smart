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
  await page.waitForURL(/\/isq-smart\/fr\/?$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.locator('h1')).toContainText('Système international des grandeurs')

  const frMenu = page.getByRole('button', { name: 'Menu' })
  await frMenu.click()
  const frNav = page.locator('#mobile-nav-menu')
  await expect(frNav.getByRole('link', { name: 'Grandeurs', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible()
})

test('French routes are statically localized with alternates', async ({ page }) => {
  const response = await page.goto('fr/quantities/part-4/t4-1/')
  expect(response?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.locator('h1')).toContainText('masse')
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/isq-smart\/quantities\/part-4\/t4-1\/$/)
  await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute('href', /\/isq-smart\/fr\/quantities\/part-4\/t4-1\/$/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/isq-smart\/fr\/quantities\/part-4\/t4-1\/$/)
  await expect(page.locator('main')).toContainText('propriété')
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

test('French route hydrates localized controls and search', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('fr/quantities/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByPlaceholder('Rechercher par nom, symbole, unité…')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Toutes les entrées' })).toBeVisible()
  await page.getByRole('button', { name: 'Rechercher', exact: true }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('combobox')).toHaveAttribute('placeholder', 'Rechercher des grandeurs, symboles, définitions, unités…')
  await dialog.getByRole('combobox').fill('masse')
  await expect(dialog.getByRole('option').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/isq-smart\/fr\/quantities\/part-4\/t4-1\/?$/)
  expect(errors).toEqual([])
})

test('French editorial pages render translated prose', async ({ page }) => {
  await page.goto('fr/about/')
  await expect(page.locator('h1')).toContainText('À propos d’ISO 80000 & CEI 80000')
  await expect(page.getByText('De quoi s’agit-il ?')).toBeVisible()
  await page.goto('fr/reference/')
  await expect(page.locator('h1')).toContainText('Référence')
  await expect(page.getByRole('heading', { name: 'Modèles d’URL' })).toBeVisible()
})
