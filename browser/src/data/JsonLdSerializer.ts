import type { Entry, PartMeta, ISO80000Unit } from './types'
import {
  NS,
  ONTOLOGY_CLASSES,
  ONTOLOGY_COLLECTIONS,
  ONTOLOGY_PROPERTIES,
  VOCAB,
  tagToClass,
  partQname,
  entryQname,
  unitQname,
  dimensionQname,
} from './ontologyConfig'
import type { KindOfQuantity, EntityConcept, ConceptHierarchy } from './ontology'
import { entryUrn, partUrn } from './urn'
import { jsonLdContextUrl } from './RdfContext'
import { publisherOf } from './PartRegistry'
import { basePartKey, sectionLabel } from './partKey'
import { unitSlug } from './unitSlug'

type JsonObject = Record<string, unknown>

export interface DimensionLite {
  slug: string
  name: string
  nameFr?: string
  nistId?: string
  unitsmlId?: string
  vectorNotation?: string
}

export interface KindLite {
  id?: string
  iri?: string
  prefLabel: { en: string; fr?: string }
  dimensionSymbol?: string
  dimensionVector?: string
  quantityIds?: readonly string[]
}

export interface EntityLite {
  iri: string
  prefLabel: { en: string; fr?: string }
}

export interface EntryJsonLdOptions {
  kindId?: string
  kind?: KindLite
  hierarchy?: ConceptHierarchy
  entityIds?: readonly string[]
  entities?: Record<string, EntityLite>
  quantityToKind?: Record<string, string>
  dimension?: DimensionLite
}

export interface EntryDocumentInput {
  entry: Entry
  meta: PartMeta
  edition: string
  options?: EntryJsonLdOptions
}

function langLiteral(value: string, lang: 'en' | 'fr'): JsonObject {
  return { '@value': value, '@language': lang }
}

function languageLiterals(en: string | undefined, fr: string | undefined): JsonObject[] {
  const values: JsonObject[] = []
  if (en) values.push(langLiteral(en, 'en'))
  if (fr) values.push(langLiteral(fr, 'fr'))
  return values
}

function asSingleOrArray(values: JsonObject[]): JsonObject | JsonObject[] | undefined {
  if (!values.length) return undefined
  return values.length === 1 ? values[0] : values
}

function typedRef(id: string, type: string): JsonObject {
  return { '@id': id, '@type': type }
}

function termNode(
  id: string,
  text: string,
  lang: 'en' | 'fr',
  formType: string,
): JsonObject {
  return {
    '@id': id,
    '@type': [ONTOLOGY_CLASSES.Term, ONTOLOGY_CLASSES.Label],
    'skosxl:literalForm': langLiteral(text, lang),
    [ONTOLOGY_PROPERTIES.hasTermFormType]: typedRef(formType, ONTOLOGY_CLASSES.TermFormType),
  }
}

function partDocumentNode(meta: PartMeta, partKey: string): JsonObject {
  const publisher = publisherOf(partKey)
  const standard = `${publisher} 80000-${basePartKey(partKey)}${partKey.includes('-') ? ` ${sectionLabel(partKey)}` : ''}`
  const titleEn = `${standard}: ${meta.title}`
  const titleFr = meta.titleFr ? `${standard}: ${meta.titleFr}` : undefined
  const titles = languageLiterals(titleEn, titleFr)
  return {
    '@id': partQname(partKey),
    '@type': ONTOLOGY_CLASSES.PublicationDocument,
    'dcterms:title': asSingleOrArray(titles),
    'dcterms:identifier': standard,
    [ONTOLOGY_PROPERTIES.hasPublicationType]: typedRef(
      VOCAB.publicationTypeInternationalStandard,
      ONTOLOGY_CLASSES.PublicationDocumentType,
    ),
    [ONTOLOGY_PROPERTIES.hasBindingnessType]: typedRef(VOCAB.bindingnessNormative, ONTOLOGY_CLASSES.BindingnessType),
  }
}

function unitNode(unit: ISO80000Unit): JsonObject {
  const slug = unitSlug(unit.en)
  return {
    '@id': unitQname(slug),
    '@type': [ONTOLOGY_CLASSES.Unit, ONTOLOGY_CLASSES.TermEntry],
    'skos:prefLabel': asSingleOrArray(languageLiterals(unit.en, unit.fr)),
    'skos:notation': unit.symbol?.length ? unit.symbol : [unit.en],
    [ONTOLOGY_PROPERTIES.hasBindingnessType]: typedRef(VOCAB.bindingnessNormative, ONTOLOGY_CLASSES.BindingnessType),
  }
}

function kindNode(kind: KindLite): JsonObject {
  const iri = kind.iri ?? `${NS.core.prefix}:${kind.id ?? ''}`
  const definitionEn = `Quantities sharing dimension vector ${kind.dimensionSymbol || kind.dimensionVector || '1'}.`
  const definitionFr = `Grandeurs partageant le vecteur de dimension ${kind.dimensionSymbol || kind.dimensionVector || '1'}.`
  return {
    '@id': iri,
    '@type': [ONTOLOGY_CLASSES.KindOfQuantity, ONTOLOGY_CLASSES.TermEntry],
    'skos:prefLabel': asSingleOrArray(languageLiterals(kind.prefLabel.en, kind.prefLabel.fr)),
    'skos:definition': asSingleOrArray(languageLiterals(definitionEn, definitionFr)),
    'skos:notation': kind.dimensionSymbol || kind.dimensionVector || '1',
    ...(kind.quantityIds?.length
      ? { [ONTOLOGY_PROPERTIES.hasMember]: kind.quantityIds.map(id => ({ '@id': entryQname(id) })) }
      : {}),
  }
}

function dimensionNode(dimension: DimensionLite): JsonObject {
  const identifier = dimension.nistId || dimension.unitsmlId || dimension.slug
  const definitionEn = `Physical dimension ${dimension.name} with vector ${dimension.vectorNotation || identifier}.`
  const definitionFr = `Dimension physique ${dimension.nameFr || dimension.name} de vecteur ${dimension.vectorNotation || identifier}.`
  return {
    '@id': dimensionQname(dimension.slug),
    '@type': [ONTOLOGY_CLASSES.Dimension, ONTOLOGY_CLASSES.TermEntry],
    'dcterms:identifier': identifier,
    'skos:prefLabel': asSingleOrArray(
      languageLiterals(dimension.name, dimension.nameFr || dimension.name),
    ),
    'skos:definition': asSingleOrArray(languageLiterals(definitionEn, definitionFr)),
  }
}

function addTermTerms(entry: Entry): { prefLabel: JsonObject; altLabels: JsonObject[] } {
  const terms: JsonObject[] = []
  let counter = 0
  const nextId = (suffix: string) => `${entryQname(entry.id)}-${suffix}-${counter++}`
  let prefLabel: JsonObject | undefined

  for (let i = 0; i < entry.designations.length; i++) {
    const d = entry.designations[i].designation
    const en = d.en?.text?.trim()
    const fr = d.fr?.text?.trim()
    const formType = i === 0 ? VOCAB.termFormFullForm : VOCAB.termFormVariant
    if (en) {
      const node = termNode(nextId(i === 0 ? 'pref' : 'alt'), en, 'en', formType)
      if (i === 0) prefLabel = node
      else terms.push(node)
    }
    if (fr) {
      const node = termNode(nextId(i === 0 ? 'pref-fr' : 'alt-fr'), fr, 'fr', i === 0 ? VOCAB.termFormFullForm : VOCAB.termFormVariant)
      if (i === 0 && !en) prefLabel = node
      else terms.push(node)
    }
  }

  for (const symbol of entry.symbols ?? []) {
    const text = symbol.trim()
    if (!text) continue
    terms.push(termNode(nextId('symbol'), text, 'en', VOCAB.termFormSymbol))
  }

  if (!prefLabel) {
    const fallback = entry.designations[0]?.designation.en?.text?.trim()
      || entry.designations[0]?.designation.fr?.text?.trim()
      || entry.num
    prefLabel = termNode(nextId('pref'), fallback, 'en', VOCAB.termFormFullForm)
  }

  return { prefLabel, altLabels: terms }
}

function entryNode(
  entry: Entry,
  meta: PartMeta,
  edition: string,
  options: EntryJsonLdOptions = {},
): JsonObject {
  const { prefLabel, altLabels } = addTermTerms(entry)
  const node: JsonObject = {
    '@id': entryQname(entry.id),
    '@type': [tagToClass(entry._tag), ONTOLOGY_CLASSES.TermEntry],
    [ONTOLOGY_PROPERTIES.identifier]: entry.num,
    [ONTOLOGY_PROPERTIES.prefLabel]: prefLabel,
    [ONTOLOGY_PROPERTIES.hasBindingnessType]: typedRef(VOCAB.bindingnessNormative, ONTOLOGY_CLASSES.BindingnessType),
    [ONTOLOGY_PROPERTIES.isPartOf]: partDocumentNode(meta, entry.partKey),
    [ONTOLOGY_PROPERTIES.urn]: entryUrn(entry, entry.partKey, edition),
  }
  if (altLabels.length) node[ONTOLOGY_PROPERTIES.altLabel] = altLabels

  const defs = languageLiterals(entry.def?.en, entry.def?.fr)
  if (defs.length) node[ONTOLOGY_PROPERTIES.definition] = asSingleOrArray(defs)

  const notes = languageLiterals(entry.remarks?.en, entry.remarks?.fr)
  if (notes.length) node[ONTOLOGY_PROPERTIES.note] = asSingleOrArray(notes)

  if (entry._tag === 'quantity' && entry.units?.length) {
    node[ONTOLOGY_PROPERTIES.hasUnit] = entry.units.map(unitNode)
  }

  const kindId = options.kindId ?? options.quantityToKind?.[entry.id]
  if (options.kind) {
    node[ONTOLOGY_PROPERTIES.hasKind] = kindNode(options.kind)
  } else if (kindId) {
    node[ONTOLOGY_PROPERTIES.hasKind] = { '@id': `${NS.core.prefix}:${kindId}` }
  }

  if (options.dimension) {
    node[ONTOLOGY_PROPERTIES.hasDimension] = dimensionNode(options.dimension)
  }

  const hierarchy = options.hierarchy?.[entry.id]
  if (hierarchy) {
    const broaderIds = hierarchy.broader.filter(id => id !== kindId && id !== `${NS.core.prefix}:${kindId}`)
    const narrowerIds = hierarchy.narrower.filter(id => id !== kindId && id !== `${NS.core.prefix}:${kindId}`)
    if (broaderIds.length) {
      node[ONTOLOGY_PROPERTIES.broader] = broaderIds.map(id => ({
        '@id': id.startsWith('kind-') ? `${NS.core.prefix}:${id}` : entryQname(id),
      }))
    }
    if (narrowerIds.length) {
      node[ONTOLOGY_PROPERTIES.narrower] = narrowerIds.map(id => ({
        '@id': id.startsWith('kind-') ? `${NS.core.prefix}:${id}` : entryQname(id),
      }))
    }
  }

  if (options.entityIds?.length) {
    node[ONTOLOGY_PROPERTIES.characterizes] = options.entityIds.map((id) => {
      const entity = options.entities?.[id]
      return { '@id': entity?.iri ?? (id.startsWith(`${NS.core.prefix}:`) ? id : `${NS.core.prefix}:${id}`) }
    })
  }

  return node
}

function flattenGraph(roots: JsonObject[]): JsonObject[] {
  const nodes = new Map<string, JsonObject>()
  const order: string[] = []

  const ensure = (id: string): JsonObject => {
    let node = nodes.get(id)
    if (!node) {
      node = { '@id': id }
      nodes.set(id, node)
      order.push(id)
    }
    return node
  }

  const flattenValue = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(flattenValue)
    if (typeof value !== 'object' || value === null) return value
    const obj = value as JsonObject
    const id = obj['@id']
    if (typeof id === 'string') {
      const target = ensure(id)
      if (Object.keys(obj).length > 1) mergeInto(target, obj)
      return { '@id': id }
    }
    return obj
  }

  const mergeInto = (target: JsonObject, source: JsonObject): void => {
    for (const [key, value] of Object.entries(source)) {
      if (key === '@id' || key === '@context') continue
      if (key === '@type') {
        const existing = Array.isArray(target['@type'])
          ? target['@type'] as string[]
          : target['@type'] ? [String(target['@type'])] : []
        const incoming = Array.isArray(value) ? value.map(String) : [String(value)]
        target['@type'] = [...new Set([...existing, ...incoming])]
        continue
      }
      const existing = target[key]
      const incoming = flattenValue(value)
      if (existing === undefined) {
        target[key] = incoming
        continue
      }
      const existingArr = Array.isArray(existing) ? existing : [existing]
      const incomingArr = Array.isArray(incoming) ? incoming : [incoming]
      const seen = new Set(existingArr.map(v => JSON.stringify(v)))
      for (const v of incomingArr) {
        const keyStr = JSON.stringify(v)
        if (!seen.has(keyStr)) {
          existingArr.push(v)
          seen.add(keyStr)
        }
      }
      target[key] = existingArr
    }
  }

  for (const root of roots) {
    const id = root['@id']
    if (typeof id !== 'string') throw new Error('[jsonld] root node requires @id')
    const target = ensure(id)
    mergeInto(target, root)
  }

  return order.map(id => nodes.get(id)!)
}

function datasetDocument(inputs: readonly EntryDocumentInput[]): JsonObject {
  const roots = inputs.map(({ entry, meta, edition, options }) =>
    entryNode(entry, meta, edition, options),
  )
  return {
    '@context': jsonLdContextUrl,
    '@graph': flattenGraph(roots),
  }
}

export const JsonLdSerializer = {
  forEntry(
    entry: Entry,
    meta: PartMeta,
    edition: string,
    options?: EntryJsonLdOptions,
  ): JsonObject {
    return {
      '@context': jsonLdContextUrl,
      ...entryNode(entry, meta, edition, options),
    }
  },

  forDataset(inputs: readonly EntryDocumentInput[]): JsonObject {
    return datasetDocument(inputs)
  },

  forKind(kind: KindOfQuantity): JsonObject {
    return {
      '@context': jsonLdContextUrl,
      ...kindNode({
        id: kind.id,
        iri: kind.iri,
        prefLabel: kind.prefLabel,
        dimensionSymbol: kind.dimensionSymbol,
        dimensionVector: kind.dimensionVector,
        quantityIds: kind.quantityIds,
      }),
    }
  },

  forEntity(entity: EntityConcept): JsonObject {
    return {
      '@context': jsonLdContextUrl,
      '@id': entity.iri,
      '@type': [ONTOLOGY_CLASSES.EntityConcept, ONTOLOGY_CLASSES.TermEntry],
      [ONTOLOGY_PROPERTIES.prefLabel]: asSingleOrArray(
        languageLiterals(entity.prefLabel.en, entity.prefLabel.fr),
      ),
      ...(entity.kindId ? { 'skos:broader': { '@id': `${NS.core.prefix}:${entity.kindId}` } } : {}),
    }
  },

  forIndex(parts: PartMeta[]): JsonObject {
    return {
      '@context': jsonLdContextUrl,
      '@type': 'skos:Collection',
      '@id': ONTOLOGY_COLLECTIONS.parts,
      'skos:member': parts.map(p => ({
        '@id': partQname(p.partKey),
        'dcterms:identifier': p.partKey,
        [ONTOLOGY_PROPERTIES.prefLabel]: asSingleOrArray(
          languageLiterals(p.title, p.titleFr),
        ),
        'skos:note': asSingleOrArray(languageLiterals(p.description, p.descriptionFr)),
      })),
    }
  },
}

export { entryUrn, partUrn }
