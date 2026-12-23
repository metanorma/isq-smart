import type { Entry, Lang } from './types'
import { render as renderAsciiDoc } from './asciidoc'
import { xrefMap } from './generated/xref-map'
import { langValue } from './langValue'
import { shortDefinition } from './EntryShortDef'

export class EntryTextRenderer {
  static definition(entry: Entry, lang: Lang | 'both', cache: Record<string, string>, blockCache: Record<string, string> = cache): string {
    const l: Lang = lang === 'both' ? 'en' : lang
    const raw = langValue(entry.def, l)
    return renderAsciiDoc(raw, cache, xrefMap, blockCache)
  }

  static remarks(entry: Entry, lang: Lang | 'both', cache: Record<string, string>, blockCache: Record<string, string> = cache): string {
    if (!entry.remarks) return ''
    const l: Lang = lang === 'both' ? 'en' : lang
    const raw = langValue(entry.remarks, l)
    return raw ? renderAsciiDoc(raw, cache, xrefMap, blockCache) : ''
  }

  static shortDefinition(entry: Entry, maxLen = 140, lang: Lang | 'both' = 'en'): string {
    return shortDefinition(entry, maxLen, lang)
  }
}
