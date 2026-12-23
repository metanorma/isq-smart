import type { Entry, Lang } from './types'
import { langValue } from './langValue'

export function shortDefinition(entry: Entry, maxLen = 140, lang: Lang | 'both' = 'en'): string {
  const l: Lang = lang === 'both' ? 'en' : lang
  const raw = langValue(entry.def, l)
    .replace(/\[stem[^\]]*\]\n\+{4}\n[\s\S]*?\+{4}\n?/g, '')
    .replace(/stem:\[([^\]]+)\]\s*::\s*/g, '')
    .replace(/stem:\[([^\]]+)\]/g, '')
    .replace(/<<([^>,>]+)(?:,[^>]*)?>>/g, '$1')
    .replace(/::\s*/g, ' ')
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!raw) return ''
  if (raw.length <= maxLen) return raw
  return raw.slice(0, maxLen).replace(/\s\S*$/, '…')
}
