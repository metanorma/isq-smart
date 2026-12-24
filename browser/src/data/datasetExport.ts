import { DataLoader } from './DataLoader'
import { getAllParts, getPartMeta } from './PartRegistry'
import { entryJsonLdOptions } from './entrySemantics'
import { JsonLdSerializer, type EntryDocumentInput } from './JsonLdSerializer'
import { jsonLdToTurtle } from './serialization'
import type { Entry } from './types'

/** Load every built entry with the semantic links displayed by the browser. */
export async function loadDatasetInputs(): Promise<EntryDocumentInput[]> {
  const parts = getAllParts()
  const entriesById = new Map<string, EntryDocumentInput>()

  for (const part of parts) {
    const meta = getPartMeta(part.partKey)
    if (!meta) continue
    const data = await DataLoader.loadPart(part.partKey)
    for (const entry of data.entries) {
      if (entriesById.has(entry.id)) continue
      entriesById.set(entry.id, {
        entry,
        meta,
        edition: entry.edition,
        options: entryJsonLdOptions(entry.id),
      })
    }
  }

  return [...entriesById.values()]
}

export async function buildDatasetJsonLd(): Promise<Record<string, unknown>> {
  const inputs = await loadDatasetInputs()
  return JsonLdSerializer.forDataset(inputs)
}

export async function buildDatasetTurtle(): Promise<string> {
  return jsonLdToTurtle(await buildDatasetJsonLd())
}
