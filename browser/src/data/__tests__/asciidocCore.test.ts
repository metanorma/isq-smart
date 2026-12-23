import { describe, expect, it } from 'vitest'
import { renderCoreModel, type CoreRenderNode } from '../asciidoc'

const BRACKET_ESCAPE = String.fromCharCode(0xE000)
const STEM_OPEN = String.fromCharCode(0xE010)
const STEM_CLOSE = String.fromCharCode(0xE011)
const XREF_OPEN = String.fromCharCode(0xE014)
const XREF_CLOSE = String.fromCharCode(0xE015)

function doc(...children: CoreRenderNode[]): CoreRenderNode {
  return { type: 'DocumentElement', children }
}

function paragraph(text: string): CoreRenderNode {
  return { type: 'ParagraphBlock', children: [{ type: 'TextContent', text }] }
}

describe('renderCoreModel', () => {
  it('escapes HTML and decodes character entities in text', () => {
    const html = renderCoreModel(doc(paragraph('a < b & <for x> &deg; &#x2254; &nbsp;')), { mathCache: {} })
    expect(html).toBe('<p>a &lt; b &amp; &lt;for x&gt; ° ≔  </p>')
  })

  it('renders example blocks instead of leaking AsciiDoc delimiters', () => {
    const html = renderCoreModel(doc({
      type: 'ExampleBlock',
      children: [paragraph('Example text')],
    }), { mathCache: {} })
    expect(html).toContain('<div class="example-block">')
    expect(html).toContain('<p>Example text</p>')
    expect(html).not.toContain('====')
    expect(html).not.toContain('[example]')
  })

  it('renders unordered and ordered lists', () => {
    const unordered = renderCoreModel(doc({
      type: 'ListBlock',
      marker_type: 'unordered',
      items: [
        { type: 'ListItem', children: [{ type: 'TextContent', text: 'one' }] },
        { type: 'ListItem', children: [{ type: 'TextContent', text: 'two' }] },
      ],
    }), { mathCache: {} })
    expect(unordered).toBe('<ul class="adoc-list"><li>one</li><li>two</li></ul>')

    const ordered = renderCoreModel(doc({
      type: 'ListBlock',
      marker_type: 'ordered',
      items: [{ type: 'ListItem', children: [{ type: 'TextContent', text: 'first' }] }],
    }), { mathCache: {} })
    expect(ordered).toBe('<ol class="adoc-list"><li>first</li></ol>')
  })

  it('renders definition lists with inline stem and xref tokens', () => {
    const html = renderCoreModel(doc({
      type: 'DefinitionList',
      items: [{
        type: 'DefinitionItem',
        terms: [`${STEM_OPEN}m_0${STEM_CLOSE}`],
        definitions: [`is the rest mass (${XREF_OPEN}t10-2${XREF_CLOSE})`],
      }],
    }), {
      mathCache: { m_0: '<math displaystyle="false"><mi>m</mi></math>' },
      xrefs: { 't10-2': { href: '/quantities/part-10/t10-2', name: 'rest mass' } },
    })
    expect(html).toContain('<dl class="definition-list">')
    expect(html).toContain('<dt><math displaystyle="false"><mi>m</mi></math></dt>')
    expect(html).toContain('<a class="xref" href="/quantities/part-10/t10-2">rest mass</a>')
    expect(html).not.toContain(STEM_OPEN)
    expect(html).not.toContain(XREF_OPEN)
  })

  it('renders block stem nodes with block and fallback caches', () => {
    const mathCache = { 'x^2': '<math displaystyle="false">x</math>' }
    const blockCache = { 'x^2': '<math displaystyle="true">x</math>' }
    const pass = renderCoreModel(doc({ type: 'PassBlock', content: 'x^2' }), { mathCache, mathBlockCache: blockCache })
    expect(pass).toBe('<div class="math-block"><math displaystyle="true">x</math></div>')

    const stem = renderCoreModel(doc({ type: 'StemBlock', content: 'x^2' }), { mathCache, mathBlockCache: blockCache })
    expect(stem).toBe('<div class="math-block"><math displaystyle="true">x</math></div>')

    const fallback = renderCoreModel(doc({ type: 'PassBlock', content: 'unknown' }), { mathCache })
    expect(fallback).toContain('math-fallback')
    expect(fallback).toContain('unknown')
  })

  it('renders escaped-bracket stems using the restored expression', () => {
    const html = renderCoreModel(doc(paragraph('x')), { mathCache: {} })
    expect(html).toBe('<p>x</p>')

    const stem = renderCoreModel(doc({
      type: 'ParagraphBlock',
      children: [{ type: 'StemElement', content: `[a, b${BRACKET_ESCAPE}`, stem_type: 'stem' }],
    }), { mathCache: { '[a, b]': '<math>interval</math>' } })
    expect(stem).toBe('<p><math>interval</math></p>')
  })

  it('renders latexmath stems and unresolved xrefs', () => {
    const html = renderCoreModel(doc({
      type: 'ParagraphBlock',
      children: [
        { type: 'StemElement', content: 'y \\notin A', stem_type: 'latexmath' },
        { type: 'TextContent', text: ' see ' },
        { type: 'CrossReferenceElement', target: 'iso80000-1', content: 'iso80000-1' },
      ],
    }), { mathCache: { 'y \\notin A': '<math>notin</math>' } })
    expect(html).toContain('<math>notin</math>')
    expect(html).toContain('<span class="xref-std">ISO 80000-1</span>')
  })

  it('renders inline formatting, hard breaks, links, superscript and subscript', () => {
    const html = renderCoreModel(doc({
      type: 'ParagraphBlock',
      children: [
        { type: 'BoldElement', content: 'bold' },
        { type: 'TextContent', text: ' ' },
        { type: 'ItalicElement', content: 'italic' },
        { type: 'TextContent', text: ' ' },
        { type: 'MonospaceElement', content: 'code' },
        { type: 'HardLineBreakElement' },
        { type: 'SuperscriptElement', content: 'th' },
        { type: 'SubscriptElement', content: 'i' },
        { type: 'TextContent', text: ' ' },
        { type: 'LinkElement', target: 'https://example.com', content: 'Example' },
      ],
    }), {
      mathCache: {},
      xrefs: { id: { href: '/x', name: 'X' } },
    })
    expect(html).toBe(
      '<p><strong>bold</strong> <em>italic</em> <code>code</code><br><sup>th</sup><sub>i</sub> '
      + '<a class="adoc-link" href="https://example.com">Example</a></p>',
    )
  })

  it('renders admonition blocks', () => {
    const html = renderCoreModel(doc({
      type: 'AnnotationBlock',
      annotation_type: 'NOTE',
      children: [paragraph('A note.')],
    }), { mathCache: {} })
    expect(html).toContain('<aside class="admonition admonition-note" role="note">')
    expect(html).toContain('NOTE')
    expect(html).toContain('<p>A note.</p>')
  })
})
