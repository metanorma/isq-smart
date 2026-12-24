import { describe, expect, it } from 'vitest'
import { readFilterQuery, writeFilterQuery } from '../filterQuery'

describe('filter query state', () => {
  it('reads and writes a filter parameter without dropping other params', () => {
    window.history.replaceState(null, '', '/search?ref=home')
    expect(readFilterQuery()).toBe('')
    writeFilterQuery('mass')
    expect(window.location.search).toBe('?ref=home&q=mass')
    expect(readFilterQuery()).toBe('mass')
    writeFilterQuery('   ')
    expect(window.location.search).toBe('?ref=home')
  })

  it('supports custom parameter names', () => {
    window.history.replaceState(null, '', '/')
    writeFilterQuery('length', 'ontology_q')
    expect(readFilterQuery('ontology_q')).toBe('length')
  })
})
