import type { EntryJsonLdOptions, EntityLite } from './JsonLdSerializer'
import { kindOfQuantities, quantityToKind } from './generated/kinds'
import { conceptHierarchy } from './generated/hierarchy'
import { entities, quantityEntities } from './generated/entities'
import { kindToDimension } from './generated/concept-links'
import { physicalDimensions } from './generated/physical-dimensions'
import type { KindOfQuantity } from './ontology'

interface KindDimensionInfo {
  dimensionSlug: string | null
}

const kindById = new Map<string, KindOfQuantity>(kindOfQuantities.map(k => [k.id, k]))
const entityById = new Map<string, EntityLite>(
  entities.map(e => [e.id, { iri: e.iri, prefLabel: e.prefLabel }]),
)
const dimensionBySlug = new Map(physicalDimensions.map(d => [d.slug, d]))
const entityOptionMap: Record<string, EntityLite> = Object.fromEntries(entityById)
const dimensionLinks = kindToDimension as Record<string, KindDimensionInfo | undefined>

export function entryJsonLdOptions(entryId: string): EntryJsonLdOptions {
  const kindId = quantityToKind[entryId]
  const kind = kindId ? kindById.get(kindId) : undefined
  const dimensionSlug = kindId ? dimensionLinks[kindId]?.dimensionSlug : null
  const dimension = dimensionSlug ? dimensionBySlug.get(dimensionSlug) : undefined
  const hierarchyEntry = conceptHierarchy[entryId]
  const entityIds = quantityEntities[entryId] ?? []

  return {
    kindId,
    kind: kind
      ? {
          id: kind.id,
          iri: kind.iri,
          prefLabel: kind.prefLabel,
          dimensionSymbol: kind.dimensionSymbol,
          dimensionVector: kind.dimensionVector,
          quantityIds: kind.quantityIds,
        }
      : undefined,
    hierarchy: hierarchyEntry ? { [entryId]: hierarchyEntry } : undefined,
    entityIds,
    entities: entityOptionMap,
    dimension: dimension
      ? {
          slug: dimension.slug,
          name: dimension.name,
          nameFr: dimension.nameFr,
          nistId: dimension.nistId,
          unitsmlId: dimension.unitsmlId,
          vectorNotation: dimension.vectorNotation,
        }
      : undefined,
  }
}
