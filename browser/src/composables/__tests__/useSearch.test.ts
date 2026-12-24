import { describe, it, expect, beforeEach } from 'vitest'
import { searchQuery, searchDomain, searchResults, searchLoading, performSearch, openSearch, closeSearch, matchLabel } from '../useSearch'

beforeEach(() => {
  openSearch()
})

describe('performSearch', () => {
  it('returns empty results for empty query', async () => {
    await performSearch('')
    expect(searchResults.value).toHaveLength(0)
  })

  it('returns results for "length"', async () => {
    await performSearch('length')
    expect(searchResults.value.length).toBeGreaterThan(0)
    expect(searchLoading.value).toBe(false)
  })

  it('limits results to 30', async () => {
    await performSearch('a')
    expect(searchResults.value.length).toBeLessThanOrEqual(30)
  })

  it('filters by domain', async () => {
    searchDomain.value = 'quantities'
    await performSearch('length')
    const entries = searchResults.value.filter(r => r.kind === 'entry')
    expect(entries.length).toBeGreaterThan(0)
    for (const r of entries) {
      expect(r.partDomain).toBe('quantities')
    }
    searchDomain.value = 'all'
  })

  it('appends ontology entities in the all domain', async () => {
    await performSearch('MeasuredQuantity')
    const ontology = searchResults.value.filter(r => r.kind === 'ontology')
    expect(ontology.length).toBeGreaterThan(0)
    expect(ontology[0]!.qname).toBe('isq:MeasuredQuantity')
  })

  it('returns only ontology results in the ontology domain', async () => {
    searchDomain.value = 'ontology'
    await performSearch('rod')
    expect(searchResults.value.length).toBeGreaterThan(0)
    for (const r of searchResults.value) {
      expect(r.kind).toBe('ontology')
    }
    searchDomain.value = 'all'
  })

  it('finds entries by French designation and accent-folded query', async () => {
    await performSearch('longueur')
    const entries = searchResults.value.filter(r => r.kind === 'entry')
    expect(entries.length).toBeGreaterThan(0)
    expect(entries[0]!.name).toBe('length')

    await performSearch('Longueur')
    expect(searchResults.value.some(r => r.kind === 'entry' && r.name === 'length')).toBe(true)
  })

  it('discards stale async results when a newer query supersedes', async () => {
    const first = performSearch('length')
    const second = performSearch('mass')
    await Promise.all([first, second])
    const entries = searchResults.value.filter(r => r.kind === 'entry')
    expect(entries.length).toBeGreaterThan(0)
    expect(entries[0]!.name).toBe('mass')
  })
})

describe('closeSearch', () => {
  it('closes the search modal', () => {
    openSearch()
    expect(searchQuery.value).toBe('')
    closeSearch()
    expect(searchResults.value).toHaveLength(0)
  })
})

describe('matchLabel', () => {
  it('returns human-readable labels for known fields', () => {
    expect(matchLabel('number')).toBe('Number')
    expect(matchLabel('name')).toBe('Name')
    expect(matchLabel('symbol')).toBe('Symbol')
  })

  it('returns empty string for unknown field', () => {
    expect(matchLabel('nonexistent')).toBe('')
  })
})
