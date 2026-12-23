import { describe, expect, it } from 'vitest'
import { initCeradoc } from 'ceradoc'
import { BRACKET_ESCAPE, contentHash as preprocessHash, prepareField } from '../../scripts/asciidoc-preprocess.mjs'
import { contentHash, renderCoreModel, type CoreRenderNode } from '../../src/data/asciidoc'
import { asciidocCache } from '../../src/data/generated/asciidoc-cache'

function coreDocument(core: unknown): CoreRenderNode {
  const node = core as CoreRenderNode
  return { type: 'DocumentElement', children: node.children ?? [] }
}

function collectTypes(node: unknown, types: Set<string>): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, types)
    return
  }
  const record = node as Record<string, unknown>
  if (typeof record.type === 'string') types.add(record.type)
  for (const value of Object.values(record)) collectTypes(value, types)
}

describe('Ceradoc AsciiDoc cache pipeline', () => {
  it('uses the same content hash on both sides of the cache', () => {
    for (const sample of ['plain text', 'stem:[x^2]', 'é à ° ≔']) {
      expect(contentHash(sample)).toBe(preprocessHash(sample))
    }
  })

  it('parses nested bracket stems through Ceradoc and restores the expression', async () => {
    const engine = await initCeradoc()
    const source = 'stem:[[a, b\\] = {x in bb(sf(R)) &#x2223; a <= x <= b}]'
    const prepared = prepareField(source)
    expect(prepared).toContain(BRACKET_ESCAPE)
    const core = engine.parseToCore(`${prepared}\n`)
    const expr = '[a, b] = {x in bb(sf(R)) &#x2223; a <= x <= b}'
    const html = renderCoreModel(coreDocument(core), {
      mathCache: { [expr]: '<math>interval</math>' },
    })
    expect(html).toContain('<math>interval</math>')
    expect(html).not.toContain('\\')
  })

  it('preserves inline math and xrefs inside Ceradoc definition lists', async () => {
    const engine = await initCeradoc()
    const source = 'where\n\n'
      + 'stem:[m_0]:: is the rest mass (<<t10-2>>) of that particle, and\n'
      + 'stem:[c_0]:: is speed of light in vacuum (<<iso80000-1>>)\n'
    const core = engine.parseToCore(`${prepareField(source)}\n`)
    const html = renderCoreModel(coreDocument(core), {
      mathCache: {
        m_0: '<math><mi>m</mi></math>',
        c_0: '<math><mi>c</mi></math>',
      },
      xrefs: { 't10-2': { href: '/quantities/part-10/t10-2', name: 'rest mass' } },
    })
    expect(html).toContain('<dl class="definition-list">')
    expect(html).toContain('<dt><math><mi>m</mi></math></dt>')
    expect(html).toContain('<a class="xref" href="/quantities/part-10/t10-2">rest mass</a>')
    expect(html).toContain('<span class="xref-std">ISO 80000-1</span>')
    expect(html).not.toContain('<<')
    expect(html).not.toContain(String.fromCharCode(0xE010))
  })

  it('renders examples, lists and latexmath from Ceradoc CoreModel', async () => {
    const engine = await initCeradoc()
    const source = '[example]\n====\n* item stem:[x]\n====\n\nAfter latexmath:[y \\notin A].\n'
    const core = engine.parseToCore(`${prepareField(source)}\n`)
    const html = renderCoreModel(coreDocument(core), {
      mathCache: {
        x: '<math><mi>x</mi></math>',
        'y \\notin A': '<math><mo>∉</mo></math>',
      },
    })
    expect(html).toContain('<div class="example-block">')
    expect(html).toContain('<ul class="adoc-list"><li>item <math><mi>x</mi></math></li></ul>')
    expect(html).toContain('<math><mo>∉</mo></math>')
    expect(html).not.toContain('====')
    expect(html).not.toContain('latexmath:[')
  })

  it('renders every cached dataset field without leaking AsciiDoc markers', () => {
    const entries = Object.entries(asciidocCache) as [string, CoreRenderNode][]
    expect(entries.length).toBeGreaterThan(3000)
    const residual = /\[example\]|\[stem(?:%unnumbered)?\]|\[latexmath(?:%unnumbered)?\]|\+\+\+\+|stem:\[|latexmath:\[|====|<<|>>|[\uE000\uE010\uE011\uE012\uE013\uE014\uE015]/
    const types = new Set<string>()
    for (const [key, node] of entries) {
      collectTypes(node, types)
      const html = renderCoreModel(node, {
        mathCache: {},
        mathBlockCache: {},
        xrefs: { 't10-2': { href: '/quantities/part-10/t10-2', name: 'rest mass' } },
      })
      expect(html, `cached field ${key}`).not.toMatch(residual)
    }
    for (const type of [
      'AnnotationBlock', 'BoldElement', 'CrossReferenceElement', 'DefinitionList',
      'ExampleBlock', 'HardLineBreakElement', 'ItalicElement', 'ListBlock',
      'PassBlock', 'StemBlock', 'StemElement', 'SuperscriptElement',
    ]) {
      expect(types.has(type), `cache contains ${type}`).toBe(true)
    }
  })
})
