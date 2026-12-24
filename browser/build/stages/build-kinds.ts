import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RawEntry } from '../types'
import type { BuildContext } from '../buildContext'
import type { KindOfQuantity } from '../../src/data/ontology'
import { UnitsDbModel } from '../model/UnitsDbModel'
import {
  cleanVector,
  formatVector,
  slugifyVector,
  type DimensionVector,
} from '../model/DimensionVector'
import { NS } from '../../src/data/ontologyConfig'

type DimensionClassification =
  | { status: 'resolved'; vector: DimensionVector }
  | { status: 'no-units' }
  | { status: 'unresolved' }

/** Units whose dimension cannot be derived from UnitsDB (upstream data gaps). */
const KNOWN_UNRESOLVED_UNIT_IDS = new Set(['t7-26.1', 't7-26.2', 't9-33', 't9-34'])

function classifyEntryDimension(entry: RawEntry, model: UnitsDbModel): DimensionClassification {
  const units = entry.units ?? []
  if (!units.length) return { status: 'no-units' }
  for (const unit of units) {
    const vector = model.resolveUnitDimension(unit)
    if (vector) return { status: 'resolved', vector: cleanVector(vector) }
  }
  return { status: 'unresolved' }
}

export interface UnresolvedUnitEntry {
  id: string
  num: string
  part: string
  units: { en: string; fr?: string; symbol?: string[] }[]
}

export interface KindBuildResult {
  kinds: KindOfQuantity[]
  quantityToKind: Record<string, string>
  unresolved: UnresolvedUnitEntry[]
  noUnits: string[]
}

export function buildKinds(
  rawEntries: readonly RawEntry[],
  ctx: BuildContext,
  generatedDir: string,
  model: UnitsDbModel,
): KindBuildResult {
  const byDimension = new Map<string, { vec: DimensionVector; vecStr: string; entryIds: string[] }>()
  const unresolved: UnresolvedUnitEntry[] = []
  const noUnits: string[] = []

  for (const entry of rawEntries) {
    if (ctx.isExcluded(entry.part.toString())) continue
    const classification = classifyEntryDimension(entry, model)
    if (classification.status === 'unresolved') {
      unresolved.push({
        id: entry.id,
        num: entry.num,
        part: entry.part.toString(),
        units: (entry.units ?? []).map(u => ({ en: u.en, fr: u.fr, symbol: u.symbol })),
      })
      continue
    }
    if (classification.status === 'no-units') noUnits.push(entry.id)
    const dim = classification.status === 'resolved' ? classification.vector : {}
    const vecStr = formatVector(dim)

    if (!byDimension.has(vecStr)) {
      byDimension.set(vecStr, { vec: dim, vecStr, entryIds: [] })
    }
    byDimension.get(vecStr)!.entryIds.push(entry.id)
  }

  const unknownUnresolved = unresolved.filter(entry => !KNOWN_UNRESOLVED_UNIT_IDS.has(entry.id))
  if (unknownUnresolved.length) {
    throw new Error(
      `[kinds] ${unknownUnresolved.length} entr${unknownUnresolved.length === 1 ? 'y has' : 'ies have'} unresolved units: `
      + unknownUnresolved.map(e => `${e.id} (${e.units.map(u => u.symbol?.join('/') || u.en).join('; ')})`).join(', '),
    )
  }
  if (unresolved.length) {
    console.warn(
      `[kinds] ${unresolved.length} entr${unresolved.length === 1 ? 'y has' : 'ies have'} unresolved units and were excluded from kinds: `
      + unresolved.map(e => e.id).join(', '),
    )
  }
  if (noUnits.some(id => !id.startsWith('t11-'))) {
    console.warn(`[kinds] Entries without units classified as dimensionless: ${noUnits.filter(id => !id.startsWith('t11-')).join(', ')}`)
  }

  const kinds: KindOfQuantity[] = []
  const quantityToKind: Record<string, string> = {}

  for (const [vecStr, info] of byDimension) {
    if (info.entryIds.length === 0) continue
    const slug = slugifyVector(vecStr)
    const id = `kind-${slug}`
    const label = model.kindLabel(info.vec)

    kinds.push({
      id,
      iri: `${NS.core.prefix}:${id}`,
      level: 0,
      axis: 'quantity',
      prefLabel: label,
      dimensionVector: vecStr,
      dimensionSymbol: vecStr || '1',
      quantityIds: [...info.entryIds],
    })

    for (const entryId of info.entryIds) {
      quantityToKind[entryId] = id
    }

    ctx.routes.add(`/kinds/${slug}`)
  }

  kinds.sort((a, b) => b.quantityIds.length - a.quantityIds.length || a.dimensionVector.localeCompare(b.dimensionVector))
  ctx.routes.add('/kinds')

  writeFileSync(
    resolve(generatedDir, 'kinds.ts'),
    `import type { KindOfQuantity } from '../ontology'\n`
    + `export const kindOfQuantities: KindOfQuantity[] = ${JSON.stringify(kinds, null, 2)}\n`
    + `export const quantityToKind: Record<string, string> = ${JSON.stringify(quantityToKind, null, 2)}\n`
    + `export const unresolvedUnitEntries: { id: string; num: string; part: string; units: { en: string; fr?: string; symbol?: string[] }[] }[] = ${JSON.stringify(unresolved, null, 2)}\n`,
  )

  return { kinds, quantityToKind, unresolved, noUnits }
}
