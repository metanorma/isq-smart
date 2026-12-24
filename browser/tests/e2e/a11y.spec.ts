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
