import { describe, it, expect } from 'vitest'
import { Parser } from 'n3'
import {
  generateEntryJsonLd,
  generateIndexJsonLd,
  jsonLdToTurtle,
} from '../../data/serialization'
import {
  generateBibTeX,
  generateChicago,
  generateRis,
} from '../../data/citation'
import {
  partUrn,
  entryUrn,
} from '../../data/urn'
import { ONTOLOGY_CLASSES, ONTOLOGY_PROPERTIES, VOCAB } from '../../data/ontologyConfig'
import { JsonLdSerializer } from '../../data/JsonLdSerializer'
import { jsonLdContextUrl } from '../../data/RdfContext'
import type { Entry, QuantityEntry, PartMeta } from '../../data/types'

// ── Test fixtures ──

function makeQuantityEntry(overrides: Partial<QuantityEntry> = {}): QuantityEntry {
  return {
    _tag: 'quantity',
    partKey: '4',
    edition: '2019',
    id: 't4-1',
    num: '4-1',
    designations: [
      { designation: { en: { text: 'length' } } },
      { designation: { en: { text: 'L' } } },
    ],
    symbols: ['l'],
    def: { en: 'linear extent' },
    units: [{ en: 'metre', symbol: ['m'] }],
    remarks: { en: 'Length does not include width.' },
    ...overrides,
  }
}

function makeMathEntry(overrides: Partial<Entry> = {}): Entry {
  return {
    _tag: 'math',
    partKey: '2',
    edition: '2019',
    id: 't2-5.1',
    num: '2-5.1',
    designations: [
      { designation: { en: { text: 'variable' } } },
    ],
    symbols: ['x'],
    def: { en: 'A symbol representing an unknown.' },
    ...overrides,
  }
}

const isoPartMeta: PartMeta = {
  domain: 'quantities',
  partKey: '4',
  title: 'Mechanics',
  description: 'Mass, force, pressure, energy, power',
  icon: '⚙',
  accent: 'slate',
}

const iecPartMeta: PartMeta = {
  domain: 'quantities',
  partKey: '6',
  title: 'Electromagnetism',
  description: 'Electric and magnetic quantities',
  icon: '⚡',
  accent: 'amber',
}

const mathPartMeta: PartMeta = {
  domain: 'math',
  partKey: '2-5',
  title: 'Variables & Functions',
  description: 'Variables, functions, and operators',
  icon: '𝝨',
  accent: 'violet',
  parentPart: '2',
}

// ── URN generation ──

describe('partUrn', () => {
  it('generates ISO URN for ISO parts', () => {
    const urn = partUrn('4', '2019')
    expect(urn).toBe('urn:iso:std:iso:80000:-4:ed-2:en')
  })

  it('generates IEC URN for IEC parts', () => {
    const urn = partUrn('6', '2022')
    expect(urn).toBe('urn:iec:std:iec:80000-6:2022-11:::')
  })

  it('handles sub-sections by extracting base part', () => {
    const urn = partUrn('2-5', '2019')
    expect(urn).toBe('urn:iso:std:iso:80000:-2:ed-2:en')
  })

  it('generates IEC URN for Part 13', () => {
    const urn = partUrn('13', '2025')
    expect(urn).toBe('urn:iec:std:iec:80000-13:2025-02:::')
  })
})

describe('entryUrn', () => {
  it('generates ISO entry URN with :item:', () => {
    const entry = makeQuantityEntry()
    const urn = entryUrn(entry, '4', '2019')
    expect(urn).toContain(':item:4-1')
  })

  it('generates IEC entry URN without :item:', () => {
    const entry = makeQuantityEntry({ partKey: '6' })
    const urn = entryUrn(entry, '6', '2022')
    expect(urn).toContain('4-1')
    expect(urn).not.toContain(':item:')
  })
})

// ── JSON-LD generation ──

function parseTurtle(ttl: string) {
  return new Parser().parse(ttl)
}

describe('generateEntryJsonLd', () => {
  it('produces valid, complete JSON-LD for a quantity entry', () => {
    const entry = makeQuantityEntry()
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>

    expect(result['@context']).toBe(jsonLdContextUrl)
    expect(result['@id']).toBe('isq:t4-1')
    expect(result['@type']).toEqual([ONTOLOGY_CLASSES.Quantity, ONTOLOGY_CLASSES.TermEntry])
    expect(result[ONTOLOGY_PROPERTIES.identifier]).toBe('4-1')
    const pref = result[ONTOLOGY_PROPERTIES.prefLabel]
    expect(pref['@id']).toContain('isq:t4-1-pref')
    expect(pref['@type']).toEqual(['smart:Term', 'skosxl:Label'])
    expect(pref['skosxl:literalForm']).toEqual({ '@value': 'length', '@language': 'en' })
    expect(pref['smart:hasTermFormType']['@id']).toBe(VOCAB.termFormFullForm)
    expect(result[ONTOLOGY_PROPERTIES.hasUnit]).toHaveLength(1)
    expect(result[ONTOLOGY_PROPERTIES.hasUnit][0]['@id']).toBe('isq:unit:metre')
    expect(result[ONTOLOGY_PROPERTIES.note]).toEqual({ '@value': 'Length does not include width.', '@language': 'en' })
    expect(result[ONTOLOGY_PROPERTIES.definition]).toEqual({ '@value': 'linear extent', '@language': 'en' })
    expect(result['smart:hasBindingnessType']).toEqual({
      '@id': VOCAB.bindingnessNormative,
      '@type': 'smart:BindingnessType',
    })
    expect(result[ONTOLOGY_PROPERTIES.isPartOf]['@id']).toBe('isq:part-4')
    expect(result[ONTOLOGY_PROPERTIES.isPartOf]['@type']).toBe('smart:PublicationDocument')
    expect(result[ONTOLOGY_PROPERTIES.urn]).toContain('urn:')
  })

  it('includes French definitions and labels with language tags', () => {
    const entry = makeQuantityEntry({
      designations: [
        { designation: { en: { text: 'mass' }, fr: { text: 'masse' } } },
      ],
      def: { en: 'property of a body', fr: 'propriété d’un corps' },
      remarks: { en: 'note', fr: 'remarque' },
    })
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>

    expect(result[ONTOLOGY_PROPERTIES.definition]).toEqual([
      { '@value': 'property of a body', '@language': 'en' },
      { '@value': 'propriété d’un corps', '@language': 'fr' },
    ])
    expect(result[ONTOLOGY_PROPERTIES.note]).toEqual([
      { '@value': 'note', '@language': 'en' },
      { '@value': 'remarque', '@language': 'fr' },
    ])
    const alt = result[ONTOLOGY_PROPERTIES.altLabel] as Record<string, any>[]
    expect(alt.some(a => a['skosxl:literalForm']['@language'] === 'fr' && a['skosxl:literalForm']['@value'] === 'masse')).toBe(true)
  })

  it('links subsection entries to their actual Part 11 subsection document', () => {
    const entry = makeQuantityEntry({ id: 't11-4.1', num: '11-4.1', partKey: '11-4' })
    const result = generateEntryJsonLd(entry, { ...isoPartMeta, partKey: '11', title: 'Characteristic numbers' }, '2019') as Record<string, any>
    expect(result[ONTOLOGY_PROPERTIES.isPartOf]['@id']).toBe('isq:part-11-4')
    expect(result[ONTOLOGY_PROPERTIES.isPartOf]['dcterms:identifier']).toBe('ISO 80000-11 §4')
  })

  it('produces valid JSON-LD for a math entry', () => {
    const entry = makeMathEntry()
    const result = generateEntryJsonLd(entry, mathPartMeta, '2019') as Record<string, any>

    expect(result['@id']).toBe('isq:t2-5.1')
    expect(result['@type']).toEqual([ONTOLOGY_CLASSES.MathConcept, ONTOLOGY_CLASSES.TermEntry])
    expect(result[ONTOLOGY_PROPERTIES.hasUnit]).toBeUndefined()
  })

  it('includes altLabels for additional designations and symbols', () => {
    const entry = makeQuantityEntry()
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>
    const altLabels = result[ONTOLOGY_PROPERTIES.altLabel] as Record<string, any>[]
    const values = altLabels.map(a => a['skosxl:literalForm']['@value'])

    expect(values).toContain('L')
    expect(values).toContain('l')
  })

  it('includes units as IRI-bearing isq:Unit nodes with notation', () => {
    const entry = makeQuantityEntry()
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>
    const units = result[ONTOLOGY_PROPERTIES.hasUnit] as Record<string, any>[]

    expect(units).toHaveLength(1)
    expect(units[0]['@id']).toBe('isq:unit:metre')
    expect(units[0]['@type']).toEqual([ONTOLOGY_CLASSES.Unit, ONTOLOGY_CLASSES.TermEntry])
    expect(units[0]['skos:notation']).toEqual(['m'])
  })

  it('omits units when entry has no units', () => {
    const entry = makeQuantityEntry({ units: undefined })
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>
    expect(result[ONTOLOGY_PROPERTIES.hasUnit]).toBeUndefined()
  })

  it('omits notes when entry has no remarks', () => {
    const entry = makeQuantityEntry({ remarks: undefined })
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>
    expect(result[ONTOLOGY_PROPERTIES.note]).toBeUndefined()
  })

  it('includes URN under isq:urn', () => {
    const entry = makeQuantityEntry()
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019') as Record<string, any>
    expect(result[ONTOLOGY_PROPERTIES.urn]).toContain('urn:')
  })

  it('includes semantic kind, dimension, hierarchy and entity links when supplied', () => {
    const entry = makeQuantityEntry()
    const result = generateEntryJsonLd(entry, isoPartMeta, '2019', {
      kindId: 'kind-m',
      kind: {
        id: 'kind-m',
        iri: 'isq:kind-m',
        prefLabel: { en: 'mass-type quantities', fr: 'grandeurs de type masse' },
        dimensionSymbol: 'M',
        dimensionVector: 'M',
        quantityIds: ['t4-1'],
      },
      dimension: { slug: 'mass', name: 'mass', nameFr: 'masse', nistId: 'NISTd2', vectorNotation: 'M' },
      hierarchy: { 't4-1': { broader: ['kind-m', 't4-2'], narrower: ['t4-3'] } },
      entityIds: ['entity-body'],
      entities: { 'entity-body': { iri: 'isq:entity-body', prefLabel: { en: 'body' } } },
    }) as Record<string, any>

    expect(result[ONTOLOGY_PROPERTIES.hasKind]['@id']).toBe('isq:kind-m')
    expect(result[ONTOLOGY_PROPERTIES.hasDimension]['@id']).toBe('isq:dimension:mass')
    expect(result[ONTOLOGY_PROPERTIES.broader]).toEqual([{ '@id': 'isq:t4-2' }])
    expect(result[ONTOLOGY_PROPERTIES.narrower]).toEqual([{ '@id': 'isq:t4-3' }])
    expect(result[ONTOLOGY_PROPERTIES.characterizes]).toEqual([{ '@id': 'isq:entity-body' }])
  })
})

describe('generateIndexJsonLd', () => {
  it('produces valid collection JSON-LD', () => {
    const result = generateIndexJsonLd([isoPartMeta, mathPartMeta]) as Record<string, any>

    expect(result['@context']).toBe(jsonLdContextUrl)
    expect(result['@type']).toBe('skos:Collection')
    expect(result['@id']).toBe('https://w3id.org/standards/isq/parts')
    const members = result['skos:member'] as Record<string, unknown>[]
    expect(members).toHaveLength(2)
    expect(members[0]['@id']).toBe('isq:part-4')
    expect(members[1]['@id']).toBe('isq:part-2-5')
  })
})

// ── Turtle serialization ──

describe('jsonLdToTurtle', () => {
  it('produces valid Turtle with all required prefixes', () => {
    const data = generateEntryJsonLd(makeQuantityEntry(), isoPartMeta, '2019')
    const ttl = jsonLdToTurtle(data)

    expect(ttl).toContain('@prefix isq:')
    expect(ttl).toContain('@prefix smart:')
    expect(ttl).toContain('@prefix skosxl:')
    expect(ttl).toContain('@prefix dcterms:')
    expect(ttl).toContain('@prefix skos:')
    expect(parseTurtle(ttl).length).toBeGreaterThan(10)
  })

  it('ends with a period', () => {
    const data = generateEntryJsonLd(makeQuantityEntry(), isoPartMeta, '2019')
    const ttl = jsonLdToTurtle(data)
    const lastNonEmpty = ttl.split('\n').filter(l => l.trim()).at(-1)!
    expect(lastNonEmpty.trim()).toMatch(/\.$/)
  })

  it('escapes special characters in literal values', () => {
    const entry = makeQuantityEntry({ def: { en: 'a "quoted" value\nwith newline' } })
    const data = generateEntryJsonLd(entry, isoPartMeta, '2019')
    const ttl = jsonLdToTurtle(data)
    expect(ttl).toContain('\\"quoted\\"')
    expect(ttl).toContain('\\n')
  })
})

// ── Citation generators ──

describe('generateBibTeX', () => {
  it('produces BibTeX for ISO entry', () => {
    const entry = makeQuantityEntry()
    const bibtex = generateBibTeX(entry, isoPartMeta, '2019')

    expect(bibtex).toContain('@standard{')
    expect(bibtex).toContain('ISO 80000-4:2')
    expect(bibtex).toContain('International Organization for Standardization')
    expect(bibtex).toContain('length')
    expect(bibtex).toContain('year = {2019}')
  })

  it('uses IEC publisher for IEC parts', () => {
    const entry = makeQuantityEntry({ partKey: '6' })
    const bibtex = generateBibTeX(entry, iecPartMeta, '2022')

    expect(bibtex).toContain('International Electrotechnical Commission')
    expect(bibtex).not.toContain('International Organization for Standardization')
  })
})

describe('generateChicago', () => {
  it('produces Chicago citation for ISO entry', () => {
    const entry = makeQuantityEntry()
    const chicago = generateChicago(entry, isoPartMeta, '2019')

    expect(chicago).toContain('ISO 80000-4:2')
    expect(chicago).toContain('entry 4-1')
    expect(chicago).toContain('length')
    expect(chicago).toContain('International Organization for Standardization')
  })

  it('uses IEC publisher for IEC parts', () => {
    const entry = makeQuantityEntry({ partKey: '6' })
    const chicago = generateChicago(entry, iecPartMeta, '2022')

    expect(chicago).toContain('International Electrotechnical Commission')
  })
})

describe('generateRis', () => {
  it('produces RIS citation for ISO entry', () => {
    const entry = makeQuantityEntry()
    const ris = generateRis(entry, isoPartMeta, '2019')

    expect(ris).toContain('TY  - STD')
    expect(ris).toContain('PB  - International Organization for Standardization')
    expect(ris).toContain('ER  - ')
  })

  it('uses IEC publisher for IEC parts', () => {
    const entry = makeQuantityEntry({ partKey: '6' })
    const ris = generateRis(entry, iecPartMeta, '2022')

    expect(ris).toContain('PB  - International Electrotechnical Commission')
  })
})

describe('JsonLdSerializer.forDataset', () => {
  it('builds a deduplicated @graph with entries and nested semantic nodes', () => {
    const input = {
      entry: makeQuantityEntry(),
      meta: isoPartMeta,
      edition: '2019',
      options: { kindId: 'kind-m' },
    }
    const data = JsonLdSerializer.forDataset([input, input]) as Record<string, any>
    const graph = data['@graph'] as Record<string, any>[]
    const ids = graph.map(n => n['@id'])

    expect(data['@context']).toBe(jsonLdContextUrl)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('isq:t4-1')
    expect(ids).toContain('isq:part-4')
    expect(ids).toContain('isq:unit:metre')
    expect(ids.filter(id => id === 'isq:t4-1')).toHaveLength(1)
  })

  it('serializes the full graph to parseable Turtle', () => {
    const data = JsonLdSerializer.forDataset([{
      entry: makeQuantityEntry(),
      meta: isoPartMeta,
      edition: '2019',
    }])
    const ttl = jsonLdToTurtle(data)
    expect(parseTurtle(ttl).length).toBeGreaterThan(10)
  })
})
