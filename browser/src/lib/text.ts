/**
 * Shared text utilities for search filtering, highlighting and stem stripping.
 */

const SPECIAL_FOLDS: Record<string, string> = {
  œ: 'oe',
  æ: 'ae',
  ø: 'o',
  ß: 'ss',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
}

const COMBINING_MARKS = /[\u0300-\u036f]/g

/** Lowercase and strip diacritics/ligatures for accent-insensitive matching. */
export function foldText(text: string): string {
  const lowered = text.toLowerCase().normalize('NFD').replace(COMBINING_MARKS, '')
  return lowered.replace(/[œæøßłđðþ]/g, ch => SPECIAL_FOLDS[ch] ?? ch)
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  let offset = 0
  for (const ch of text) {
    const lowered = ch.toLowerCase().normalize('NFD').replace(COMBINING_MARKS, '')
    const expanded = lowered.replace(/[œæøßłđðþ]/g, c => SPECIAL_FOLDS[c] ?? c)
    for (let i = 0; i < expanded.length; i++) map.push(offset)
    folded += expanded
    offset += ch.length
  }
  map.push(text.length)
  return { folded, map }
}

export function highlightText(text: string, query: string): string {
  const q = foldText(query.trim())
  if (!q) return text
  const { folded, map } = foldWithMap(text)
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(escaped, 'g')
  let out = ''
  let cursor = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(folded)) !== null) {
    const start = map[match.index] ?? text.length
    const nextIndex = match.index + match[0].length
    const end = map[nextIndex] ?? text.length
    if (start < cursor) continue
    out += escapeText(text.slice(cursor, start))
    out += `<mark class="bg-amber-200/80 text-amber-900 rounded-sm px-0.5 -mx-0.5">${escapeText(text.slice(start, end))}</mark>`
    cursor = end
    if (match[0].length === 0) re.lastIndex++
  }
  out += escapeText(text.slice(cursor))
  return out
}

/** Strip inline AsciiDoc stem/latexmath wrappers for plain-text labels. */
export function stripInlineMarkup(text: string): string {
  let out = ''
  let cursor = 0
  while (cursor < text.length) {
    const stem = text.indexOf('stem:[', cursor)
    const latex = text.indexOf('latexmath:[', cursor)
    let index = -1
    let prefixLen = 0
    if (stem !== -1 && (latex === -1 || stem < latex)) {
      index = stem
      prefixLen = 'stem:['.length
    } else if (latex !== -1) {
      index = latex
      prefixLen = 'latexmath:['.length
    }
    if (index === -1) {
      out += text.slice(cursor)
      break
    }
    const open = index + prefixLen
    let end = -1
    for (let i = open; i < text.length; i++) {
      if (text[i] === '\\' && text[i + 1] === ']') {
        i++
        continue
      }
      if (text[i] === ']') {
        end = i
        break
      }
    }
    if (end === -1) {
      out += text.slice(cursor)
      break
    }
    out += text.slice(cursor, index)
    out += text.slice(open, end).replaceAll('\\]', ']').replace(/^"|"$/g, '')
    cursor = end + 1
  }
  return out
}

/** Plain-text rendering of AsciiDoc-heavy metadata (no block markers or wrappers). */
export function stripAsciiDocMarkup(text: string): string {
  return stripInlineMarkup(text)
    .replace(/^\[(?:example|stem|latexmath)(?:%unnumbered)?\]\s*$/gm, '')
    .replace(/^(?:====|\+{4})\s*$/gm, '')
    .replace(/<<([^>,\n]+)(?:,[^>\n]*)?>>/g, '$1')
    .replace(/^\s*[*-]\s+/gm, '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STEM_RE = /^stem:\s*\[(.+)\]\s*$/

export function stripStem(text: string): string {
  return text.replace(STEM_RE, '$1')
}
