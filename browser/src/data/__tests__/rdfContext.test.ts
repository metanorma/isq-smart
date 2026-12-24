import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { jsonLdContext, jsonLdContextUrl } from '../RdfContext'

const contextFile = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/ontologies/isq-context.jsonld'), 'utf-8'),
) as { '@context': Record<string, unknown> }

describe('JSON-LD context publication', () => {
  it('points at the published context file under the site base path', () => {
    expect(jsonLdContextUrl).toBe('https://metanorma.github.io/isq-smart/ontologies/isq-context.jsonld')
  })

  it('declares every prefix used by the Turtle/JSON-LD serializers', () => {
    expect(Object.keys(contextFile['@context']).sort()).toEqual(Object.keys(jsonLdContext).sort())
    for (const [prefix, uri] of Object.entries(jsonLdContext)) {
      expect(contextFile['@context'][prefix], prefix).toBe(uri)
    }
  })

  it('uses the published SMART and ISQ namespaces', () => {
    expect(contextFile['@context'].smart).toBe('https://w3id.org/standards/smart/ontologies/core/')
    expect(contextFile['@context'].isq).toBe('https://w3id.org/standards/isq/ontologies/core/')
    expect(contextFile['@context'].skosxl).toBe('http://www.w3.org/2008/05/skos-xl#')
  })
})
