import { SITE_URL } from '../site.config'

const BASE_PATH = '/isq-smart/'

export const jsonLdContextPath = '/ontologies/isq-context.jsonld'

/** Absolute URL of the published JSON-LD context document. */
export const jsonLdContextUrl = `${SITE_URL}${BASE_PATH}${jsonLdContextPath.replace(/^\//, '')}`

/**
 * Prefix map shared by the JSON-LD context and the Turtle writer.
 * Every compact IRI emitted by our serializers must resolve through this map.
 */
export const jsonLdContext = {
  isq: 'https://w3id.org/standards/isq/ontologies/core/',
  smart: 'https://w3id.org/standards/smart/ontologies/core/',
  skosxl: 'http://www.w3.org/2008/05/skos-xl#',
  skos: 'http://www.w3.org/2004/02/skos/core#',
  dcterms: 'http://purl.org/dc/terms/',
  rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
  rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
  owl: 'http://www.w3.org/2002/07/owl#',
  xsd: 'http://www.w3.org/2001/XMLSchema#',
  sh: 'http://www.w3.org/ns/shacl#',
  'bindingness-type': 'https://w3id.org/standards/smart/taxonomies/bindingness-type/',
  'publication-type': 'https://w3id.org/standards/smart/taxonomies/publication-type/',
  'term-form-type': 'https://w3id.org/standards/smart/taxonomies/term-form-type/',
} as const

export const ttlKnownPrefixes = new Set(Object.keys(jsonLdContext))

export function isKnownTtlPrefix(key: string): boolean {
  const colon = key.indexOf(':')
  if (colon < 0) return false
  return ttlKnownPrefixes.has(key.slice(0, colon))
}
