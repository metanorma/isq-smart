import { describe, expect, it } from 'vitest'
import { slugFromQname } from '../ontology-extract'

describe('slugFromQname', () => {
  it('normalizes namespace roots without leaving a trailing hyphen', () => {
    expect(slugFromQname('isq:')).toBe('isq')
    expect(slugFromQname('smart:')).toBe('smart')
    expect(slugFromQname('term-form-type:')).toBe('term-form-type')
    expect(slugFromQname('isq:Quantity')).toBe('isq-Quantity')
    expect(slugFromQname('isq:t3-1.1')).toBe('isq-t3-1-1')
  })
})
