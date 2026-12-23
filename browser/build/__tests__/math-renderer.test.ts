import { describe, expect, it } from 'vitest'
import { parseAsciimath } from '@plurimath/plurimath/asciimath'
import {
  isMathCacheCurrent,
  renderAsciiMath,
  renderLatexMath,
  renderWithParser,
  MATH_CACHE_SCHEMA_VERSION,
  MATH_RENDERER_VERSION,
} from '../../scripts/math-renderer.mjs'

describe('renderAsciiMath', () => {
  it('renders inline and block variants with displayStyle options', () => {
    const rendered = renderAsciiMath('x^2 + frac(1)(2)')
    expect(rendered.inline).toContain('displaystyle="false"')
    expect(rendered.block).toContain('displaystyle="true"')
    expect(rendered.latex).toBe('x^{2} + \\frac{1}{2}')
  })
})

describe('renderLatexMath', () => {
  it('renders LaTeX input through the latexmath parser', () => {
    const rendered = renderLatexMath('y \\notin A')
    expect(rendered.inline).toContain('displaystyle="false"')
    expect(rendered.inline).toContain('&#x2209;')
    expect(rendered.latex).toContain('\\notin')
  })
})

describe('renderWithParser', () => {
  it('reports unsupported constructs through the parser hook', () => {
    const diagnostic = {
      feature: 'unitsml',
      text: 'unitsml(kg)',
      index: 0,
      message: 'UnitsML is deferred',
    }
    const seen: unknown[] = []
    renderWithParser(
      (input: string, options?: { onUnsupported?: (d: unknown) => void }) => {
        options?.onUnsupported?.(diagnostic)
        return parseAsciimath(input)
      },
      'unitsml(kg)',
      (d: unknown) => seen.push(d),
    )
    expect(seen).toEqual([diagnostic])
  })
})

describe('isMathCacheCurrent', () => {
  const base = {
    schemaVersion: MATH_CACHE_SCHEMA_VERSION,
    rendererVersion: MATH_RENDERER_VERSION,
    plurimathVersion: '1.0.4',
    sources: { quantities: 'q-hash', math: 'm-hash' },
  }
  const expected = {
    plurimathVersion: '1.0.4',
    sources: { quantities: 'q-hash', math: 'm-hash' },
  }

  it('accepts a cache with matching versions and sources', () => {
    expect(isMathCacheCurrent(base, expected)).toBe(true)
  })

  it('rejects caches rendered by an older renderer', () => {
    expect(isMathCacheCurrent({ ...base, rendererVersion: MATH_RENDERER_VERSION - 1 }, expected)).toBe(false)
  })

  it('rejects caches rendered with a different Plurimath version', () => {
    expect(isMathCacheCurrent({ ...base, plurimathVersion: '0.9.0' }, expected)).toBe(false)
  })

  it('rejects caches built from different dataset sources', () => {
    expect(isMathCacheCurrent({ ...base, sources: { quantities: 'other', math: 'm-hash' } }, expected)).toBe(false)
  })
})
