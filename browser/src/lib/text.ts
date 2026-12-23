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

const STEM_RE = /^stem:\s*\[(.+)\]\s*$/

export function stripStem(text: string): string {
  return text.replace(STEM_RE, '$1')
}
