import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PAGES = [
  '',
  'quantities/',
  'quantities/part-4/t4-1/',
  'units/metre/',
  'ontology/',
  'about/',
  'fr/quantities/part-4/t4-1/',
]

for (const theme of ['light', 'dark'] as const) {
  test.describe(`accessibility — ${theme}`, () => {
    for (const path of PAGES) {
      test(`axe violations on /${path || ''}`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'chromium', 'axe runs on desktop chromium')
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
        await page.goto(path)
        await expect(page.locator('h1').first()).toBeVisible()

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
          .analyze()

        const violations = results.violations.map(v => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map(n => ({
            target: n.target.join(' '),
            summary: n.failureSummary?.replace(/\s+/g, ' '),
            html: n.html.replace(/\s+/g, ' ').slice(0, 240),
          })).slice(0, 8),
        }))
        expect(violations).toEqual([])
      })
    }
  })
}

test.describe('accessibility — interactive states', () => {
  test('Explore menu open state has no axe violations', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'desktop navigation')
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('')
    await page.getByRole('button', { name: /Explore/i }).click()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze()
    expect(results.violations).toEqual([])
  })

  test('ontology mobile drawer open state has no axe violations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('ontology/')
    await page.getByRole('button', { name: 'Browse Ontology' }).click()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze()
    expect(results.violations).toEqual([])
  })

  test('global search results state has no axe violations', async ({ page }) => {
    await page.goto('')
    await page.locator('#search-trigger:visible, #search-trigger-mobile:visible').click()
    await page.getByRole('combobox').fill('mass')
    await expect(page.getByRole('option').first()).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze()
    expect(results.violations).toEqual([])
  })

  test('French entry metadata and labels are localized without English leaks', async ({ page }) => {
    await page.goto('fr/units/metre/')
    await expect(page.getByPlaceholder('Filtrer les grandeurs…')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await page.goto('fr/ontology/isq-Quantity/')
    await expect(page).toHaveTitle(/Entité d’ontologie/)
  })
})
