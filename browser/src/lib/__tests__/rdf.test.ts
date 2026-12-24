import { Parser } from 'n3'
import { describe, expect, it } from 'vitest'
import { ontologyEntities } from '../../data/generated/ontology'
import type { OntologyEntityData } from '../../data/ontologyViewModel'
import { toTurtle, toTurtleDocument } from '../rdf'

const entities = ontologyEntities as readonly OntologyEntityData[]

describe('ontology Turtle generation', () => {
  it('produces a valid full ontology Turtle document', () => {
    const ttl = toTurtleDocument(entities.filter(e => e.slug && /^[a-zA-Z0-9_-]+$/.test(e.slug)))
    const quads = new Parser().parse(ttl)
    expect(quads.length).toBeGreaterThan(100)
  })

  it('produces valid Turtle for every individual ontology entity', () => {
    for (const entity of entities.filter(e => e.slug && /^[a-zA-Z0-9_-]+$/.test(e.slug))) {
      const ttl = toTurtle(entity)
      expect(() => new Parser().parse(ttl), entity.qname).not.toThrow()
    }
  })
})
