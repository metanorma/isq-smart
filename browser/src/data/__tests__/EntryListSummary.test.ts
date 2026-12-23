import { describe, expect, it } from 'vitest'
import { toEntryListSummary } from '../EntryListSummary'
import type { Entry } from '../types'

const entries: Entry[] = [
  {
    _tag: 'quantity',
    partKey: '4',
    edition: '2019',
    id: 't4-1',
    num: '4-1',
    designations: [{ designation: { en: { text: 'mass' }, fr: { text: 'masse' } } }],
    symbols: ['m'],
    def: { en: 'quantity of matter in a body', fr: 'quantité de matière dans un corps' },
    units: [{ en: 'kilogram', fr: 'kilogramme', symbol: ['kg'] }],
    remarks: { en: 'Very long remark text that should not ship to the listing island.' },
  },
  {
    _tag: 'math',
    partKey: '2',
    edition: '2019',
    id: 't2-5.1',
    num: '2-5.1',
    designations: [{ designation: { en: { text: 'variable' } } }],
    def: { en: 'A symbol representing an unknown.' },
    remarks: { en: 'Long math remark.' },
  },
]

describe('toEntryListSummary', () => {
  it('keeps listing fields and drops remarks', () => {
    const [quantity, math] = toEntryListSummary(entries)
    expect(quantity.id).toBe('t4-1')
    expect(quantity.num).toBe('4-1')
    expect(quantity.designations).toEqual(entries[0].designations)
    expect(quantity._tag).toBe('quantity')
    if (quantity._tag === 'quantity') {
      expect(quantity.units).toEqual(entries[0]._tag === 'quantity' ? entries[0].units : undefined)
    }
    expect('remarks' in quantity).toBe(false)
    expect(math._tag).toBe('math')
    expect('remarks' in math).toBe(false)
  })

  it('caps long definitions while preserving short ones', () => {
    const long: Entry[] = [{ ...(entries[0] as Extract<Entry, { _tag: 'quantity' }>), def: { en: 'word '.repeat(100) } }]
    const [summary] = toEntryListSummary(long)
    expect(summary.def.en.length).toBeLessThanOrEqual(201)
    expect(summary.def.en.endsWith('…')).toBe(true)
    const [short] = toEntryListSummary([entries[0]])
    expect(short.def.en).toBe('quantity of matter in a body')
  })
})
