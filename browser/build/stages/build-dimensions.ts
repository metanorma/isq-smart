import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { BuildContext } from '../buildContext'
import type { IsoUnit } from './types'
import { UnitsDbModel, type UnitsDbDimensionModel } from '../model/UnitsDbModel'
import { BASE_DIMENSIONS } from '../model/DimensionVector'

export interface PhysicalDimension {
  nistId: string
  unitsmlId: string
  slug: string
  name: string
  nameFr?: string
  shortName: string
  dimensionless: boolean
  vector: { base: string; power: number }[]
  vectorNotation: string
  linkedQuantities: string[]
  isoEntries: { id: string; num: string; name: string; nameFr?: string; part: string; unitSlugs: string[] }[]
  isoUnitSlugs: string[]
  qudtUri?: string
}

export interface DimensionsBuildResult {
  isoUnits: IsoUnit[]
  physicalDimensions: PhysicalDimension[]
}

export function buildDimensions(
  isoUnits: IsoUnit[],
  unitsdb: string | UnitsDbModel,
  ctx: BuildContext,
  generatedDir: string,
): DimensionsBuildResult {
  const model = typeof unitsdb === 'string' ? UnitsDbModel.load(unitsdb) : unitsdb

  if (model.dimensions.length === 0) {
    writeFileSync(resolve(generatedDir, 'physical-dimensions.ts'), 'export const physicalDimensions = []\n')
    return { isoUnits, physicalDimensions: [] }
  }

  const isoQuantityByName = new Map<string, { id: string; num: string; name: string; nameFr?: string; part: string }[]>()
  for (const u of isoUnits) {
    for (const q of u.quantities) {
      const key = q.name.toLowerCase().replace(/ <.*>/, '')
      if (!isoQuantityByName.has(key)) isoQuantityByName.set(key, [])
      isoQuantityByName.get(key)!.push(q)
    }
  }

  const isoUnitByName = new Map<string, string[]>()
  for (const u of isoUnits) {
    for (const q of u.quantities) {
      const key = q.name.toLowerCase().replace(/ <.*>/, '')
      if (!isoUnitByName.has(key)) isoUnitByName.set(key, [])
      isoUnitByName.get(key)!.push(u.slug)
    }
  }

  const quantityShortsByDimension = new Map<UnitsDbDimensionModel, string[]>()
  for (const quantity of model.quantities) {
    if (!quantity.dimension) continue
    const list = quantityShortsByDimension.get(quantity.dimension) ?? []
    list.push(quantity.shortName)
    quantityShortsByDimension.set(quantity.dimension, list)
  }

  const physicalDimensions = model.dimensions.map(dim => {
    const linkedQuantNames = quantityShortsByDimension.get(dim) ?? []

    const linkedIsoEntries: PhysicalDimension['isoEntries'] = []
    const seenIds = new Set<string>()
    for (const qn of linkedQuantNames) {
      const normalized = qn.toLowerCase().replace(/_/g, ' ')
      const matches = isoQuantityByName.get(normalized) ?? []
      for (const m of matches) {
        if (!seenIds.has(m.id)) {
          seenIds.add(m.id)
          linkedIsoEntries.push({
            ...m,
            unitSlugs: isoUnitByName.get(m.name.toLowerCase().replace(/ <.*>/, '')) ?? [],
          })
        }
      }
    }

    const linkedUnitSlugs = new Set<string>()
    for (const entry of linkedIsoEntries) {
      for (const us of entry.unitSlugs) linkedUnitSlugs.add(us)
    }

    const vector = BASE_DIMENSIONS
      .filter(({ key: baseKey }) => Boolean(dim.vector[baseKey]))
      .map(({ key: baseKey, symbol }) => ({ base: symbol, power: dim.vector[baseKey]! }))

    const dimQuantities = model.quantities.filter(q => q.dimension === dim)
    const exactFr = dimQuantities.find(q => q.nameFr && q.nameEn.toLowerCase() === dim.name.toLowerCase())?.nameFr
    const fallbackFr = dimQuantities.find(q => q.nameFr)?.nameFr
    const nameFr = exactFr ?? fallbackFr ?? dim.name

    return {
      nistId: dim.nistId,
      unitsmlId: dim.unitsmlId,
      slug: dim.slug,
      name: dim.name,
      nameFr,
      shortName: dim.shortName,
      dimensionless: Boolean(dim.raw.dimensionless),
      vector,
      vectorNotation: dim.vectorNotation || '1',
      linkedQuantities: linkedQuantNames,
      isoEntries: linkedIsoEntries,
      isoUnitSlugs: Array.from(linkedUnitSlugs),
      qudtUri: dim.raw.references?.find(r => r.authority === 'qudt')?.uri,
    }
  }).sort((a, b) => {
    if (a.dimensionless !== b.dimensionless) return a.dimensionless ? 1 : -1
    if (a.vector.length !== b.vector.length) return a.vector.length - b.vector.length
    return a.name.localeCompare(b.name)
  })

  for (const d of physicalDimensions) ctx.routes.add(`/dimensions/${d.slug}`)

  const dimByUnitSlug = new Map<string, { unitsmlId: string; slug: string }>()
  for (const d of physicalDimensions) {
    for (const us of d.isoUnitSlugs ?? []) {
      if (!dimByUnitSlug.has(us)) dimByUnitSlug.set(us, { unitsmlId: d.unitsmlId, slug: d.slug })
    }
  }

  for (const u of isoUnits) {
    const dim = dimByUnitSlug.get(u.slug)
    if (dim && !u.dimensionRef) {
      u.dimensionRef = dim.unitsmlId
      u.dimensionSlug = dim.slug
    }
  }

  writeFileSync(
    resolve(generatedDir, 'physical-dimensions.ts'),
    `export const physicalDimensions = ${JSON.stringify(physicalDimensions)}\n`,
  )

  return { isoUnits, physicalDimensions }
}
