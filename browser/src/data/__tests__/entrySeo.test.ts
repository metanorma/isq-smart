import { describe, it, expect } from 'vitest'
import { resolveEntryDetailView } from '../entryViewModel'
import type { PartMeta, QuantityEntry } from '../types'

const meta: PartMeta = {
  domain: 'quantities',
  partKey: '4',
  title: 'Mechanics',
  description: 'Mass, force, pressure, energy, power',
  icon: 'mechanics',
  accent: 'brand',
}

function makeEntry(partKey: string, num: string): QuantityEntry {
  return {
    _tag: 'quantity',
    partKey,
    edition: '2019',
    id: `t${num.replace('.', '-')}`,
    num,
    designations: [{ designation: { en: { text: 'mass' } } }],
    symbols: ['m'],
    def: { en: 'property of a body which expresses itself in terms of inertia' },
    units: [{ en: 'kilogram', symbol: ['kg'] }],
  }
}

describe('entry SEO metadata', () => {
  it('uses plain entry name, number and publisher standard in the title', () => {
    const entry = makeEntry('4', '4-1')
    const view = resolveEntryDetailView(
      entry, '4', meta, 'quantities', ['2019'], false, [entry], { mathCache: {}, latexCache: {} },
    )
    expect(view.seoTitle).toBe('mass — 4-1 (ISO 80000-4) | ISQ Browser')
    expect(view.ogTitle).toBe('mass — 4-1 (ISO 80000-4)')
    expect(view.seoDescription).toBe('property of a body which expresses itself in terms of inertia')
  })

  it('uses the IEC publisher for IEC-published parts', () => {
    const entry = makeEntry('6', '6-1')
    const meta6: PartMeta = { ...meta, partKey: '6', title: 'Electromagnetism' }
    const view = resolveEntryDetailView(
      entry, '6', meta6, 'quantities', ['2022'], false, [entry], { mathCache: {}, latexCache: {} },
    )
    expect(view.seoTitle).toContain('(IEC 80000-6)')
  })

  it('falls back to the part description when the definition is empty', () => {
    const entry = makeEntry('4', '4-2')
    const view = resolveEntryDetailView(
      { ...entry, def: { en: '' } }, '4', meta, 'quantities', ['2019'], false, [entry], { mathCache: {}, latexCache: {} },
    )
    expect(view.seoDescription).toBe(meta.description)
  })
})
