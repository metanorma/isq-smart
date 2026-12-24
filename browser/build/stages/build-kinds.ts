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

function entryDimension(entry: RawEntry, model: UnitsDbModel): DimensionVector {
  for (const unit of entry.units ?? []) {
    const vector = model.resolveUnitDimension(unit)
    if (vector) return cleanVector(vector)
  }
  return {}
}

export interface KindBuildResult {
  kinds: KindOfQuantity[]
  quantityToKind: Record<string, string>
}

export function buildKinds(
  rawEntries: readonly RawEntry[],
  ctx: BuildContext,
  generatedDir: string,
  model: UnitsDbModel,
): KindBuildResult {
  const byDimension = new Map<string, { vec: DimensionVector; vecStr: string; entryIds: string[] }>()

  for (const entry of rawEntries) {
    if (ctx.isExcluded(entry.part.toString())) continue
    const dim = entryDimension(entry, model)
    const vecStr = formatVector(dim)

    if (!byDimension.has(vecStr)) {
      byDimension.set(vecStr, { vec: dim, vecStr, entryIds: [] })
    }
    byDimension.get(vecStr)!.entryIds.push(entry.id)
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
      iri: `isq:${id}`,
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
    + `export const quantityToKind: Record<string, string> = ${JSON.stringify(quantityToKind, null, 2)}\n`,
  )

  return { kinds, quantityToKind }
}
