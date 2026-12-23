const INLINE_MACROS = ['stem:', 'latexmath:'] as const

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function findMacroEnd(text: string, start: number): number {
  for (let i = start; i < text.length; i++) {
    if (text[i] === '\\' && text[i + 1] === ']') {
      i++
      continue
    }
    if (text[i] === ']') return i
  }
  return -1
}

function nextMacro(text: string, from: number): { index: number; name: string } | null {
  let best: { index: number; name: string } | null = null
  for (const name of INLINE_MACROS) {
    const index = text.indexOf(`${name}[`, from)
    if (index !== -1 && (!best || index < best.index)) best = { index, name }
  }
  return best
}

/** Render inline stem:[expr] / latexmath:[expr] designation text to MathML. */
export function renderInline(text: string, mathCache: Record<string, string>): string {
  if (!text) return ''
  let out = ''
  let cursor = 0
  while (cursor < text.length) {
    const macro = nextMacro(text, cursor)
    if (!macro) {
      out += escapeHtml(text.slice(cursor))
      break
    }
    const open = macro.index + macro.name.length + 1
    const end = findMacroEnd(text, open)
    if (end === -1) {
      out += escapeHtml(text.slice(cursor))
      break
    }
    out += escapeHtml(text.slice(cursor, macro.index))
    const expr = text.slice(open, end).replaceAll('\\]', ']')
    const mathml = mathCache[expr]
    out += mathml ?? `<code class="math-inline">${escapeHtml(expr)}</code>`
    cursor = end + 1
  }
  return out
}
