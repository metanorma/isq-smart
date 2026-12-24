import { describe, expect, it } from 'vitest'
import { frenchPatternForFile } from '../i18n-routes'

describe('frenchPatternForFile', () => {
  it('mirrors static index and leaf Astro routes under /fr', () => {
    expect(frenchPatternForFile('index.astro')).toBe('/fr')
    expect(frenchPatternForFile('quantities/index.astro')).toBe('/fr/quantities')
    expect(frenchPatternForFile('about/emblem.mdx')).toBeNull()
    expect(frenchPatternForFile('methodology/concept-system.astro')).toBe('/fr/methodology/concept-system')
  })

  it('keeps dynamic segments in mirrored routes', () => {
    expect(frenchPatternForFile('quantities/part-[part]/[id].astro')).toBe('/fr/quantities/part-[part]/[id]')
    expect(frenchPatternForFile('units/[slug].astro')).toBe('/fr/units/[slug]')
  })

  it('skips 404, endpoints and existing fr directory pages', () => {
    expect(frenchPatternForFile('404.astro')).toBeNull()
    expect(frenchPatternForFile('quantities/part-[part]/[id].jsonld.ts')).toBeNull()
    expect(frenchPatternForFile('fr/about/index.astro')).toBeNull()
  })
})
