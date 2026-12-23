/**
 * Metanorma AsciiDoc processor.
 *
 * Dataset def/remarks fields are parsed at prebuild time by Ceradoc
 * (`scripts/render-asciidoc.mjs`) into a content-hash-keyed CoreModel cache.
 * This module walks the cached CoreModel to HTML synchronously for Astro.
 * Unknown inputs fall back to the legacy regex renderer.
 */

import { asset } from '../lib/asset'
import { escapeHtml as esc, renderInline } from './asciidocInline'
import { asciidocCache } from './generated/asciidoc-cache'

export { renderInline } from './asciidocInline'

const BRACKET_ESCAPE = '\uE000'
const STEM_TOKEN_START = '\uE010'
const STEM_TOKEN_END = '\uE011'
const LATEX_TOKEN_START = '\uE012'
const LATEX_TOKEN_END = '\uE013'
const XREF_TOKEN_START = '\uE014'
const XREF_TOKEN_END = '\uE015'

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: '\u00A0',
  deg: '°',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  mdash: '—',
  ndash: '–',
  hellip: '…',
  times: '×',
  divide: '÷',
  pm: '±',
  minus: '−',
  le: '≤',
  ge: '≥',
  ne: '≠',
  asymp: '≈',
  infin: '∞',
  pi: 'π',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  mu: 'μ',
  sigma: 'σ',
  omega: 'ω',
  Omega: 'Ω',
  Delta: 'Δ',
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9A-Fa-f]+);/g, (match, hex) => {
      const cp = parseInt(hex, 16)
      return cp >= 0 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : match
    })
    .replace(/&#(\d+);/g, (match, dec) => {
      const cp = parseInt(dec, 10)
      return cp >= 0 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : match
    })
    .replace(/&([a-zA-Z][a-zA-Z0-9]*);/g, (match, name) => NAMED_ENTITIES[name] ?? match)
}

function escAttr(s: string): string {
  return esc(s).replace(/"/g, '&quot;')
}

function restoreBrackets(s: string): string {
  return s.replaceAll(BRACKET_ESCAPE, ']')
}

export interface CoreRenderNode {
  type?: string
  text?: string
  content?: string | null
  terms?: string[] | null
  definitions?: string[] | null
  term?: string | null
  items?: CoreRenderNode[] | null
  children?: CoreRenderNode[] | null
  attached_children?: CoreRenderNode[] | null
  md?: string | null
  stem_type?: string | null
  target?: string | null
  title?: string | null
  marker_type?: string | null
  annotation_type?: string | null
  [key: string]: unknown
}

export interface CoreRenderOptions {
  mathCache: Record<string, string>
  mathBlockCache?: Record<string, string>
  xrefs?: Record<string, { href?: string; name: string }>
}

/** FNV-1a 64-bit hash over UTF-16 code units. Must match scripts/render-asciidoc.mjs. */
export function contentHash(text: string): string {
  let hash = 0xcbf29ce484222325n
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i))
    hash = BigInt.asUintN(64, hash * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

function formatExternalRef(id: string): string {
  return id
    .replace(/^(iso|iec|cei)(\d+)-(.+)/i, (_, p, n, r) => `${p.toUpperCase()} ${n}-${r}`)
    .replace(/^(iso|iec|cei)(\d+)$/i, (_, p, n) => `${p.toUpperCase()} ${n}`)
}

function renderXref(
  target: string,
  content: string | undefined,
  options: CoreRenderOptions,
): string {
  const hasCustomContent = content !== undefined && content !== target && !content.startsWith('locality:')
  const ref = target ? options.xrefs?.[target] : undefined
  if (ref?.href) {
    const label = hasCustomContent ? content! : ref.name
    return `<a class="xref" href="${escAttr(asset(ref.href))}">${renderInline(decodeEntities(label), options.mathCache)}</a>`
  }
  const label = hasCustomContent ? content! : formatExternalRef(target)
  return `<span class="xref-std">${renderInline(decodeEntities(label), options.mathCache)}</span>`
}

function renderXrefInner(inner: string, options: CoreRenderOptions): string {
  const comma = inner.indexOf(',')
  const target = comma === -1 ? inner : inner.slice(0, comma)
  const content = comma === -1 ? undefined : inner.slice(comma + 1)
  return renderXref(target, content, options)
}

function renderStem(content: string, mathCache: Record<string, string>): string {
  const expr = restoreBrackets(content)
  const mathml = mathCache[expr]
  if (mathml) return mathml
  return `<code class="math-inline">${esc(expr)}</code>`
}

function renderBlockStem(content: string, blockCache: Record<string, string>): string {
  const expr = restoreBrackets(content).trim()
  if (!expr) return ''
  const mathml = blockCache[expr]
  if (mathml) return `<div class="math-block">${mathml}</div>`
  return `<div class="math-block math-fallback"><code>${esc(expr)}</code></div>`
}

function readToken(text: string, start: number, endMarker: string): { content: string; next: number } | null {
  const end = text.indexOf(endMarker, start)
  if (end === -1) return null
  return { content: text.slice(start, end), next: end + endMarker.length }
}

/** Render inline text that may contain protected markup tokens from DefinitionList flattening. */
function renderInlineMarked(text: string, options: CoreRenderOptions): string {
  let out = ''
  let cursor = 0
  while (cursor < text.length) {
    const ch = text[cursor]
    if (ch === STEM_TOKEN_START) {
      const token = readToken(text, cursor + 1, STEM_TOKEN_END)
      if (!token) {
        out += esc(decodeEntities(text.slice(cursor)))
        break
      }
      out += renderStem(token.content, options.mathCache)
      cursor = token.next
      continue
    }
    if (ch === LATEX_TOKEN_START) {
      const token = readToken(text, cursor + 1, LATEX_TOKEN_END)
      if (!token) {
        out += esc(decodeEntities(text.slice(cursor)))
        break
      }
      out += renderStem(token.content, options.mathCache)
      cursor = token.next
      continue
    }
    if (ch === XREF_TOKEN_START) {
      const token = readToken(text, cursor + 1, XREF_TOKEN_END)
      if (!token) {
        out += esc(decodeEntities(text.slice(cursor)))
        break
      }
      out += renderXrefInner(token.content, options)
      cursor = token.next
      continue
    }
    let next = cursor + 1
    while (next < text.length && !/[\uE010\uE012\uE014]/.test(text[next])) next++
    out += esc(decodeEntities(text.slice(cursor, next)))
    cursor = next
  }
  return out
}

function renderInlineContent(
  node: CoreRenderNode,
  options: CoreRenderOptions,
): string {
  if (node.children?.length) return renderNodes(node.children, options)
  if (typeof node.content === 'string') return renderInlineMarked(node.content, options)
  return ''
}

function renderNodes(nodes: CoreRenderNode[] | null | undefined, options: CoreRenderOptions): string {
  if (!nodes?.length) return ''
  let out = ''
  for (const node of nodes) {
    if (node && typeof node === 'object') out += renderNode(node, options)
  }
  return out
}

function renderNode(node: CoreRenderNode, options: CoreRenderOptions): string {
  const blockCache = options.mathBlockCache ?? options.mathCache
  switch (node.type) {
    case 'DocumentElement':
    case 'SectionElement':
    case 'Block':
    case 'AbstractBlock':
      return renderNodes(node.children, options)
    case 'ParagraphBlock': {
      const inner = renderNodes(node.children, options)
      return inner.trim() ? `<p>${inner}</p>` : ''
    }
    case 'ExampleBlock': {
      const title = node.title
        ? `<p class="example-title">${esc(decodeEntities(node.title))}</p>`
        : ''
      return `<div class="example-block">${title}${renderNodes(node.children, options)}</div>`
    }
    case 'AnnotationBlock': {
      const kind = String(node.annotation_type ?? 'NOTE').toLowerCase()
      const label = node.annotation_type
        ? `<p class="admonition-label">${esc(decodeEntities(node.annotation_type))}</p>`
        : ''
      const inner = node.children?.length
        ? renderNodes(node.children, options)
        : renderInlineMarked(String(node.content ?? ''), options)
      return `<aside class="admonition admonition-${escAttr(kind)}" role="note">${label}${inner}</aside>`
    }
    case 'ListBlock': {
      const ordered = /^(ordered|arabic|decimal|loweralpha|upperalpha|lowerroman|upperroman|callout)/.test(
        String(node.marker_type ?? ''),
      )
      const tag = ordered ? 'ol' : 'ul'
      return `<${tag} class="adoc-list">${renderNodes(node.items, options)}</${tag}>`
    }
    case 'ListItem': {
      const inner = node.children?.length
        ? renderNodes(node.children, options)
        : renderInlineMarked(String(node.content ?? ''), options)
      return `<li>${inner}</li>`
    }
    case 'DefinitionList': {
      const items = (node.items ?? []).map(item => {
        const termList = item.terms?.length ? item.terms : item.term ? [item.term] : []
        const terms = termList.map(t => renderInlineMarked(t, options)).join(', ')
        const definitions = (item.definitions ?? []).map(d => renderInlineMarked(d, options)).join('<br>')
        const attached = renderNodes(item.attached_children, options)
        return `<dt>${terms}</dt><dd>${definitions}${attached}</dd>`
      }).join('')
      return items ? `<dl class="definition-list">${items}</dl>` : ''
    }
    case 'PassBlock':
    case 'StemBlock':
      return renderBlockStem(String(node.content ?? ''), blockCache)
    case 'TextContent':
      return renderInlineMarked(String(node.text ?? ''), options)
    case 'StemElement':
      return renderStem(String(node.content ?? ''), options.mathCache)
    case 'CrossReferenceElement':
      return renderXref(
        String(node.target ?? ''),
        typeof node.content === 'string' ? node.content : undefined,
        options,
      )
    case 'LinkElement': {
      const target = String(node.target ?? '')
      const label = typeof node.content === 'string' ? node.content : target
      if (!target) return esc(decodeEntities(label))
      return `<a class="adoc-link" href="${escAttr(target)}">${esc(decodeEntities(label))}</a>`
    }
    case 'BoldElement':
      return `<strong>${renderInlineContent(node, options)}</strong>`
    case 'ItalicElement':
      return `<em>${renderInlineContent(node, options)}</em>`
    case 'MonospaceElement':
      return `<code>${renderInlineContent(node, options)}</code>`
    case 'SuperscriptElement':
      return `<sup>${renderInlineContent(node, options)}</sup>`
    case 'SubscriptElement':
      return `<sub>${renderInlineContent(node, options)}</sub>`
    case 'HardLineBreakElement':
    case 'LineBreakElement':
      return '<br>'
    default: {
      if (node.children?.length) return renderNodes(node.children, options)
      if (typeof node.content === 'string') return renderInlineMarked(node.content, options)
      if (typeof node.text === 'string') return renderInlineMarked(node.text, options)
      return ''
    }
  }
}

/** Render a Ceradoc CoreModel node tree to HTML. */
export function renderCoreModel(node: CoreRenderNode, options: CoreRenderOptions): string {
  return renderNode(node, options)
}

const BLOCK_STEM = /\[stem%unnumbered\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const BLOCK_LATEXMATH = /\[latexmath%unnumbered\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const INLINE_STEM = /stem:\[([^\]]+)\]/g
const INLINE_LATEXMATH = /latexmath:\[([^\]]+)\]/g
const ANY_XREF = /<<([^>]+)>>/g

function renderLegacy(
  text: string,
  mathCache: Record<string, string>,
  xrefs: Record<string, { href?: string; name: string }> | undefined,
  mathBlockCache: Record<string, string>,
): string {
  let result = text

  result = result.replace(new RegExp(BLOCK_STEM.source, BLOCK_STEM.flags), (_, expr) => {
    const key = expr.trim()
    const mathml = mathBlockCache[key]
    if (mathml) return `\n\n<div class="math-block">${mathml}</div>\n\n`
    return `\n\n<div class="math-block math-fallback"><code>${esc(key)}</code></div>\n\n`
  })

  result = result.replace(new RegExp(BLOCK_LATEXMATH.source, BLOCK_LATEXMATH.flags), (_, expr) => {
    const key = expr.trim()
    const mathml = mathBlockCache[key]
    if (mathml) return `\n\n<div class="math-block">${mathml}</div>\n\n`
    return `\n\n<div class="math-block math-fallback"><code>${esc(key)}</code></div>\n\n`
  })

  result = result.replace(new RegExp(INLINE_STEM.source, INLINE_STEM.flags), (_, expr) => {
    const mathml = mathCache[expr]
    if (mathml) return mathml
    return `<code class="math-inline">${esc(expr)}</code>`
  })

  result = result.replace(new RegExp(INLINE_LATEXMATH.source, INLINE_LATEXMATH.flags), (_, expr) => {
    const mathml = mathCache[expr]
    if (mathml) return mathml
    return `<code class="math-inline">${esc(expr)}</code>`
  })

  result = result.replace(new RegExp(ANY_XREF.source, ANY_XREF.flags), (_, id) => {
    const ref = xrefs?.[id]
    if (ref?.href) {
      return `<a class="xref" href="${asset(ref.href)}">${esc(ref.name)}</a>`
    }
    return `<span class="xref-std">${esc(formatExternalRef(id))}</span>`
  })

  return result
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => p.startsWith('<div') ? p : `<p>${p.replace(/\n/g, ' ')}</p>`)
    .join('')
}

/** Render Metanorma AsciiDoc text to HTML. */
export function render(
  text: string,
  mathCache: Record<string, string>,
  xrefs?: Record<string, { href?: string; name: string }>,
  mathBlockCache: Record<string, string> = mathCache,
): string {
  if (!text) return ''
  const cached = asciidocCache[contentHash(text)]
  if (cached && typeof cached === 'object') {
    return renderCoreModel(cached as CoreRenderNode, { mathCache, mathBlockCache, xrefs })
  }
  return renderLegacy(text, mathCache, xrefs, mathBlockCache)
}
