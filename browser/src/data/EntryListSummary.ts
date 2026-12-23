import type { Entry } from './types'
import { shortDefinition } from './EntryShortDef'

/** Reduce entries to the fields needed by listing islands (drops remarks/long defs). */
export function toEntryListSummary(entries: Entry[]): Entry[] {
  return entries.map(entry => {
    const base = {
      partKey: entry.partKey,
      edition: entry.edition,
      id: entry.id,
      num: entry.num,
      designations: entry.designations,
      symbols: entry.symbols,
      def: {
        en: shortDefinition(entry, 200, 'en'),
        ...(entry.def?.fr ? { fr: shortDefinition(entry, 200, 'fr') } : {}),
      },
    }
    if (entry._tag === 'quantity') {
      return { ...base, _tag: 'quantity' as const, units: entry.units }
    }
    return { ...base, _tag: 'math' as const }
  })
}
