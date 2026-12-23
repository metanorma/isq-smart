// Pure helpers shared by scripts/render-asciidoc.mjs and tests.

export const BRACKET_ESCAPE = '\uE000'
export const STEM_TOKEN_START = '\uE010'
export const STEM_TOKEN_END = '\uE011'
export const LATEX_TOKEN_START = '\uE012'
export const LATEX_TOKEN_END = '\uE013'
export const XREF_TOKEN_START = '\uE014'
export const XREF_TOKEN_END = '\uE015'

const PRUNE_KEYS = new Set([
  'source_line',
  'callouts',
  'lines',
  'edges',
  'metadata_entries',
  'element_attributes',
])

export function contentHash(text) {
  let hash = 0xcbf29ce484222325n
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i))
    hash = BigInt.asUintN(64, hash * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

function findMacroEnd(text, start) {
  for (let i = start; i < text.length; i++) {
    if (text[i] === '\\' && text[i + 1] === ']') {
      i++
      continue
    }
    if (text[i] === ']') return i
  }
  return -1
}

function nextInlineMacro(text, from) {
  let best = null
  for (const name of ['stem:', 'latexmath:']) {
    const index = text.indexOf(`${name}[`, from)
    if (index !== -1 && (!best || index < best.index)) best = { index, name }
  }
  return best
}

/** Protect `\]` inside inline stem/latexmath macros so Ceradoc sees the real closer. */
function protectBracketEscapes(line) {
  let out = ''
  let cursor = 0
  while (cursor < line.length) {
    const macro = nextInlineMacro(line, cursor)
    if (!macro) {
      out += line.slice(cursor)
      break
    }
    const open = macro.index + macro.name.length + 1
    const end = findMacroEnd(line, open)
    if (end === -1) {
      out += line.slice(cursor)
      break
    }
    out += line.slice(cursor, open)
    out += line.slice(open, end).replaceAll('\\]', BRACKET_ESCAPE)
    cursor = end
  }
  return out
}

/**
 * Ceradoc's CoreModel flattens DefinitionItem terms/definitions to plain
 * strings (losing inline stems and xrefs). Replace those inline constructs
 * with private-use tokens that the renderer expands again.
 */
function tokenizeDefinitionLine(line) {
  let out = ''
  let cursor = 0
  while (cursor < line.length) {
    const macro = nextInlineMacro(line, cursor)
    const xref = line.indexOf('<<', cursor)
    const macroFirst = macro !== null && (xref === -1 || macro.index <= xref)
    if (macroFirst) {
      const open = macro.index + macro.name.length + 1
      const end = findMacroEnd(line, open)
      if (end === -1) {
        out += line.slice(cursor)
        break
      }
      const content = line.slice(open, end).replaceAll('\\]', ']')
      const start = macro.name === 'stem:' ? STEM_TOKEN_START : LATEX_TOKEN_START
      const finish = macro.name === 'stem:' ? STEM_TOKEN_END : LATEX_TOKEN_END
      out += line.slice(cursor, macro.index)
      out += start + content + finish
      cursor = end + 1
      continue
    }
    if (xref !== -1) {
      const close = line.indexOf('>>', xref + 2)
      if (close === -1) {
        out += line.slice(cursor)
        break
      }
      out += line.slice(cursor, xref)
      out += XREF_TOKEN_START + line.slice(xref + 2, close) + XREF_TOKEN_END
      cursor = close + 2
      continue
    }
    out += line.slice(cursor)
    break
  }
  return out
}

export function prepareField(text) {
  const lines = text.split('\n')
  let inDefinition = false
  let previousEndedWithBreak = false
  const prepared = lines.map(line => {
    const isDefinitionLine = /^.+?::(?:\s|$)/.test(line)
    const isContinuation = inDefinition && previousEndedWithBreak && line.trim() !== ''
    let result
    if (isDefinitionLine || isContinuation) {
      result = tokenizeDefinitionLine(line)
    } else {
      result = protectBracketEscapes(line)
    }
    if (line.trim() === '') {
      inDefinition = false
    } else if (isDefinitionLine) {
      inDefinition = true
    } else if (!isContinuation) {
      inDefinition = false
    }
    previousEndedWithBreak = /\s\+$/.test(line)
    return result
  })
  return prepared.join('\n')
}

export function prune(node) {
  if (Array.isArray(node)) return node.map(prune)
  if (!node || typeof node !== 'object') return node
  const out = {}
  for (const [key, value] of Object.entries(node)) {
    if (PRUNE_KEYS.has(key)) continue
    out[key] = prune(value)
  }
  return out
}
