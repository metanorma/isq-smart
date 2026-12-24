import { describe, expect, it } from 'vitest'
import { generateOntologyDiagrams, sanitizeMermaidLabel } from '../mermaidDiagram'
import type { OntologyEntityData } from '../../data/ontologyViewModel'

const entities = [
  {
    uri: 'https://example.org/isq#Quantity',
    qname: 'isq:Quantity',
    slug: 'isq-Quantity',
    label: 'Quantity',
    description: 'A quantity with `<script>` "quotes" and [brackets]',
    ontology: 'isq',
    type: 'class',
  },
  {
    uri: 'https://example.org/isq#Unit',
    qname: 'isq:Unit',
    slug: 'isq-Unit',
    label: 'Unit',
    description: 'A unit',
    ontology: 'isq',
    type: 'class',
    parent: 'isq:Quantity',
  },
  {
    uri: 'https://example.org/isq#hasUnit',
    qname: 'isq:hasUnit',
    slug: 'isq-hasUnit',
    label: 'has unit',
    description: '',
    ontology: 'isq',
    type: 'objectProperty',
    domain: ['isq:Quantity'],
    range: ['isq:Unit'],
  },
] as unknown as OntologyEntityData[]

describe('mermaid diagram generator', () => {
  it('sanitizes labels and strips markup characters/newlines', () => {
    expect(sanitizeMermaidLabel('<script>alert("x")</script>\nnext`')).toBe('scriptalert(x)/script next')
    expect(sanitizeMermaidLabel('a'.repeat(100), 10)).toHaveLength(10)
  })

  it('generates safe, deterministic diagrams with strict click links', () => {
    const diagrams = generateOntologyDiagrams(entities)
    expect(diagrams.length).toBeGreaterThan(0)
    for (const diagram of diagrams) {
      expect(diagram.chart).not.toMatch(/<script|javascript:/i)
      expect(diagram.chart.startsWith('classDiagram')).toBe(true)
    }
    expect(diagrams[0]!.chart).toContain('isq_Quantity <|-- isq_Unit')
    expect(diagrams[0]!.chart).toContain('click isq_Quantity href "/isq-smart/ontology/isq-Quantity"')
  })
})
