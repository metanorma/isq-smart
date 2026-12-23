import { describe, it, expect } from 'vitest'
import { pickMathExpressions } from '../mathCache'

describe('pickMathExpressions', () => {
  it('keeps only requested expressions present in the cache', () => {
    const cache = { a: '<math>a</math>', b: '<math>b</math>', c: '<math>c</math>' }
    expect(pickMathExpressions(cache, ['a', 'c', 'missing'])).toEqual({
      a: '<math>a</math>',
      c: '<math>c</math>',
    })
  })

  it('returns an empty map for no expressions', () => {
    expect(pickMathExpressions({ a: '<math>a</math>' }, [])).toEqual({})
  })
})
