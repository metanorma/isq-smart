/**
 * Metanorma AsciiDoc processor.
 * Renders AsciiDoc markup in ISO 80000 definitions and remarks to HTML.
 *
 * Handles: block math, inline math, cross-references, paragraph breaks.
 */

import { asset } from '../lib/asset'

const BLOCK_STEM = /\[stem%unnumbered\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const BLOCK_LATEXMATH = /\[latexmath%unnumbered\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const INLINE_STEM = /stem:\[([^\]]+)\]/g
const INLINE_LATEXMATH = /latexmath:\[([^\]]+)\]/g
const ANY_XREF = /<<([^>]+)>>/g

/** Render Metanorma AsciiDoc text to HTML. */
export function render(
  text: string,
  mathCache: Record<string, string>,
  xrefs?: Record<string, { href?: string; name: string }>,
  mathBlockCache: Record<string, string> = mathCache,
): string {
  if (!text) return ''
  let result = text

  // 1. Block stems
  result = result.replace(new RegExp(BLOCK_STEM.source, BLOCK_STEM.flags), (_, expr) => {
    const key = expr.trim()
    const mathml = mathBlockCache[key]
    if (mathml) return `\n\n<div class="math-block">${mathml}</div>\n\n`
    return `\n\n<div class="math-block math-fallback"><code>${esc(key)}</code></div>\n\n`
  })

  // 2. Block LaTeX math
  result = result.replace(new RegExp(BLOCK_LATEXMATH.source, BLOCK_LATEXMATH.flags), (_, expr) => {
    const key = expr.trim()
    const mathml = mathBlockCache[key]
    if (mathml) return `\n\n<div class="math-block">${mathml}</div>\n\n`
    return `\n\n<div class="math-block math-fallback"><code>${esc(key)}</code></div>\n\n`
  })

  // 3. Inline stems (pre-rendered with displayStyle: false)
  result = result.replace(new RegExp(INLINE_STEM.source, INLINE_STEM.flags), (_, expr) => {
    const mathml = mathCache[expr]
    if (mathml) return mathml
    return `<code class="math-inline">${esc(expr)}</code>`
  })

  // 4. Inline LaTeX math
  result = result.replace(new RegExp(INLINE_LATEXMATH.source, INLINE_LATEXMATH.flags), (_, expr) => {
    const mathml = mathCache[expr]
    if (mathml) return mathml
    return `<code class="math-inline">${esc(expr)}</code>`
  })

  // 5. Cross-references — render as hyperlinks when xref map is available
  result = result.replace(new RegExp(ANY_XREF.source, ANY_XREF.flags), (_, id) => {
    const ref = xrefs?.[id]
    if (ref?.href) {
      return `<a class="xref" href="${asset(ref.href)}">${esc(ref.name)}</a>`
    }
    return `<span class="xref-std">${esc(formatExternalRef(id))}</span>`
  })

  // 6. Paragraphs
  return result
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => p.startsWith('<div') ? p : `<p>${p.replace(/\n/g, ' ')}</p>`)
    .join('')
}

/** Render inline stem:[expr] / latexmath:[expr] designation text to MathML. */
export function renderInline(text: string, mathCache: Record<string, string>): string {
  if (!text) return ''
  return text.replace(new RegExp(INLINE_STEM.source, INLINE_STEM.flags), (_, expr) => {
    const mathml = mathCache[expr]
    if (mathml) return mathml
    return `<code class="math-inline">${esc(expr)}</code>`
  }).replace(new RegExp(INLINE_LATEXMATH.source, INLINE_LATEXMATH.flags), (_, expr) => {
    const mathml = mathCache[expr]
    if (mathml) return mathml
    return `<code class="math-inline">${esc(expr)}</code>`
  })
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function formatExternalRef(id: string): string {
  return id
    .replace(/^(iso|iec|cei)(\d+)-(.+)/i, (_, p, n, r) => `${p.toUpperCase()} ${n}-${r}`)
    .replace(/^(iso|iec|cei)(\d+)$/i, (_, p, n) => `${p.toUpperCase()} ${n}`)
}
