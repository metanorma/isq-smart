import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BASE_PATH, SITE_URL } from '../../src/site.config'

const browserRoot = resolve(import.meta.dirname, '..', '..')
const repoRoot = resolve(browserRoot, '..')

describe('SSOT documentation consistency', () => {
  it('documents every pinned data checkout SHA used by CI', () => {
    const workflows = ['build.yml', 'deploy.yml', 'link-check.yml']
    const browserReadme = readFileSync(resolve(browserRoot, 'README.md'), 'utf-8')
    const rootReadme = readFileSync(resolve(repoRoot, 'README.adoc'), 'utf-8')
    for (const workflow of workflows) {
      const text = readFileSync(resolve(repoRoot, '.github/workflows', workflow), 'utf-8')
      const pins = [...text.matchAll(/^\s+ref:\s+([0-9a-f]{40})$/gm)].map(m => m[1]!)
      expect(pins.length, workflow).toBeGreaterThanOrEqual(3)
      for (const pin of pins) {
        expect(browserReadme, `${workflow} ${pin}`).toContain(pin)
        expect(rootReadme, `${workflow} ${pin}`).toContain(pin)
      }
    }
  })

  it('docs point to the site config SSOT for deployment origin and base path', () => {
    const browserReadme = readFileSync(resolve(browserRoot, 'README.md'), 'utf-8')
    const rootReadme = readFileSync(resolve(repoRoot, 'README.adoc'), 'utf-8')
    for (const text of [browserReadme, rootReadme]) {
      expect(text).toContain('src/site.config.ts')
      expect(text).toContain(BASE_PATH)
      expect(text).toContain(SITE_URL)
    }
    expect(rootReadme).not.toMatch(/configured in `astro\.config\.ts`/)
    expect(browserReadme).not.toMatch(/configured in `astro\.config\.ts`/)
  })
})
