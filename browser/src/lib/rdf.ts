import { ontologyPrefixes } from '../data/generated/ontology'
import { escapeTurtle, declarePrefixes } from './turtle-writer'

interface Entity {
  uri: string
  qname: string
  label: string
  description: string
  ontology: string
  type: string
  parent?: string
  domain?: string[]
  range?: string[]
  functional?: boolean
  targetClass?: string
  targetSubjectsOf?: string
  targetObjectsOf?: string
  constraints?: { path: string; minCount?: number; maxCount?: number; datatype?: string; nodeKind?: string; classValue?: string; hasValue?: string }[]
  scheme?: string
  instanceOf?: string[]
  topConcepts?: string[]
  version?: string
  imports?: string[]
  scopeNote?: string
  example?: string
  altLabel?: string
  isPartOf?: string[]
  identifier?: string
  assertions?: { predicate: string; objects: string[] }[]
  literals?: { predicate: string; value: string; datatype?: string }[]
}

function allPrefixMap(): Map<string, string> {
  const map = new Map<string, string>()
  for (const p of ontologyPrefixes as readonly { prefix: string; uri: string }[]) {
    if (p.prefix) map.set(p.prefix, p.uri)
  }
  const standards: [string, string][] = [
    ['rdf', 'http://www.w3.org/1999/02/22-rdf-syntax-ns#'],
    ['rdfs', 'http://www.w3.org/2000/01/rdf-schema#'],
    ['owl', 'http://www.w3.org/2002/07/owl#'],
    ['skos', 'http://www.w3.org/2004/02/skos/core#'],
    ['skosxl', 'http://www.w3.org/2008/05/skos-xl#'],
    ['sh', 'http://www.w3.org/ns/shacl#'],
    ['dcterms', 'http://purl.org/dc/terms/'],
    ['xsd', 'http://www.w3.org/2001/XMLSchema#'],
  ]
  for (const [prefix, uri] of standards) if (!map.has(prefix)) map.set(prefix, uri)
  return map
}

function prefixHeader(): string {
  return declarePrefixes(
    [...allPrefixMap().entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([prefix, uri]) => ({ prefix, uri })),
  )
}

function ttlRef(value: string): string {
  if (/^https?:\/\//.test(value) || /^urn:/.test(value)) return `<${value}>`
  return value
}

function entitySubject(entity: Entity): string {
  return entity.qname.endsWith(':') ? `<${entity.uri}>` : entity.qname
}

function entityBody(entity: Entity): string {
  const types: string[] = []
  switch (entity.type) {
    case 'class':
      types.push('owl:Class')
      break
    case 'objectProperty':
      types.push('owl:ObjectProperty')
      break
    case 'datatypeProperty':
      types.push('owl:DatatypeProperty')
      break
    case 'annotationProperty':
      types.push('owl:AnnotationProperty')
      break
    case 'shape':
      types.push('sh:NodeShape')
      break
    case 'concept':
      types.push('skos:Concept')
      break
    case 'conceptScheme':
      types.push('skos:ConceptScheme')
      break
    case 'ontology':
      types.push('owl:Ontology')
      break
    case 'individual':
      types.push(...(entity.instanceOf?.length ? entity.instanceOf : ['owl:NamedIndividual']))
      break
    default:
      types.push('rdf:Resource')
  }

  if (entity.instanceOf?.length && entity.type !== 'individual') {
    types.push(...entity.instanceOf)
  }
  if (!types.length) types.push('owl:NamedIndividual')
  const uniqueTypes = [...new Set(types)]

  const predicates: string[] = []
  predicates.push(`  rdfs:label "${escapeTurtle(entity.label)}"`)

  if (entity.description) {
    predicates.push(`  skos:definition "${escapeTurtle(entity.description)}"`)
  }
  if (entity.parent) {
    predicates.push(`  rdfs:subClassOf ${ttlRef(entity.parent)}`)
  }
  if (entity.domain?.length) {
    predicates.push(entity.domain.length === 1
      ? `  rdfs:domain ${ttlRef(entity.domain[0])}`
      : `  rdfs:domain [ owl:unionOf ( ${entity.domain.map(ttlRef).join(' ')} ) ]`)
  }
  if (entity.range?.length) {
    predicates.push(entity.range.length === 1
      ? `  rdfs:range ${ttlRef(entity.range[0])}`
      : `  rdfs:range [ owl:unionOf ( ${entity.range.map(ttlRef).join(' ')} ) ]`)
  }
  if (entity.functional) predicates.push('  a owl:FunctionalProperty')
  if (entity.targetClass) predicates.push(`  sh:targetClass ${ttlRef(entity.targetClass)}`)
  if (entity.scheme) predicates.push(`  skos:inScheme ${ttlRef(entity.scheme)}`)
  if (entity.scopeNote) predicates.push(`  skos:scopeNote "${escapeTurtle(entity.scopeNote)}"`)
  if (entity.version) predicates.push(`  owl:versionInfo "${escapeTurtle(entity.version)}"`)
  if (entity.imports?.length) {
    for (const imp of entity.imports) predicates.push(`  owl:imports ${ttlRef(imp)}`)
  }
  if (entity.identifier) predicates.push(`  dcterms:identifier "${escapeTurtle(entity.identifier)}"`)
  if (entity.isPartOf?.length) {
    for (const part of entity.isPartOf) predicates.push(`  dcterms:isPartOf ${ttlRef(part)}`)
  }
  if (entity.assertions?.length) {
    for (const assertion of entity.assertions) {
      predicates.push(`  ${assertion.predicate} ${assertion.objects.map(ttlRef).join(',\n    ')}`)
    }
  }
  if (entity.literals?.length) {
    for (const literal of entity.literals) {
      const numeric = /^-?\d+(\.\d+)?$/.test(literal.value)
      const lexical = literal.datatype && /^xsd:(decimal|integer|double|float)$/.test(literal.datatype) && numeric
        ? literal.value
        : `"${escapeTurtle(literal.value)}"${literal.datatype ? `^^${literal.datatype}` : ''}`
      predicates.push(`  ${literal.predicate} ${lexical}`)
    }
  }
  if (entity.constraints?.length) {
    for (const constraint of entity.constraints) {
      const pathTerm = constraint.path.includes(' / ')
        ? `( ${constraint.path.split(' / ').map(ttlRef).join(' ')} )`
        : ttlRef(constraint.path)
      const parts = [`sh:path ${pathTerm}`]
      if (constraint.minCount !== undefined) parts.push(`sh:minCount ${constraint.minCount}`)
      if (constraint.maxCount !== undefined) parts.push(`sh:maxCount ${constraint.maxCount}`)
      if (constraint.datatype) parts.push(`sh:datatype ${ttlRef(constraint.datatype)}`)
      if (constraint.classValue) parts.push(`sh:class ${ttlRef(constraint.classValue)}`)
      if (constraint.nodeKind) parts.push(`sh:nodeKind ${ttlRef(constraint.nodeKind)}`)
      if (constraint.hasValue) parts.push(`sh:hasValue ${ttlRef(constraint.hasValue)}`)
      predicates.push(`  sh:property [\n    ${parts.join(' ;\n    ')} ;\n  ]`)
    }
  }

  const clauses = [
    `${entitySubject(entity)} a ${uniqueTypes.join(',\n    ')}`,
    ...predicates,
  ]
  return `${clauses.join(' ;\n')} .`
}

export function toTurtle(entity: Entity): string {
  return `${prefixHeader()}\n\n${entityBody(entity)}\n`
}

export function toTurtleDocument(entities: readonly Entity[]): string {
  return `${prefixHeader()}\n\n${entities.map(entityBody).join('\n\n')}\n`
}

export function toJsonLd(entity: Entity): string {
  const context: Record<string, string> = {}
  for (const p of ontologyPrefixes) {
    context[p.prefix || ''] = p.uri
  }

  const obj: Record<string, any> = {
    '@context': context,
    '@id': entity.qname,
  }

  switch (entity.type) {
    case 'class': obj['@type'] = 'owl:Class'; break
    case 'objectProperty': obj['@type'] = 'owl:ObjectProperty'; break
    case 'datatypeProperty': obj['@type'] = 'owl:DatatypeProperty'; break
    case 'annotationProperty': obj['@type'] = 'owl:AnnotationProperty'; break
    case 'shape': obj['@type'] = 'sh:NodeShape'; break
    case 'concept': obj['@type'] = 'skos:Concept'; break
    case 'conceptScheme': obj['@type'] = 'skos:ConceptScheme'; break
    case 'ontology': obj['@type'] = 'owl:Ontology'; break
    case 'individual':
      obj['@type'] = entity.instanceOf?.length ? entity.instanceOf : 'owl:NamedIndividual'
      break
  }

  if (entity.label) obj['rdfs:label'] = entity.label
  if (entity.description) obj['skos:definition'] = entity.description
  if (entity.parent) obj['rdfs:subClassOf'] = entity.parent
  if (entity.domain?.length) obj['rdfs:domain'] = entity.domain.length === 1 ? entity.domain[0] : entity.domain
  if (entity.range?.length) obj['rdfs:range'] = entity.range.length === 1 ? entity.range[0] : entity.range
  if (entity.targetClass) obj['sh:targetClass'] = entity.targetClass
  if (entity.scheme) obj['skos:inScheme'] = entity.scheme
  if (entity.scopeNote) obj['skos:scopeNote'] = entity.scopeNote
  if (entity.version) obj['owl:versionInfo'] = entity.version
  if (entity.imports?.length) obj['owl:imports'] = entity.imports
  if (entity.identifier) obj['dcterms:identifier'] = entity.identifier
  if (entity.isPartOf?.length) obj['dcterms:isPartOf'] = entity.isPartOf.length === 1 ? entity.isPartOf[0] : entity.isPartOf
  if (entity.assertions?.length) {
    for (const a of entity.assertions) {
      obj[a.predicate] = a.objects.length === 1 ? a.objects[0] : a.objects
    }
  }
  if (entity.literals?.length) {
    for (const l of entity.literals) {
      const num = Number(l.value)
      obj[l.predicate] = l.value.trim() !== '' && !Number.isNaN(num) ? num : l.value
    }
  }
  if (entity.constraints?.length) {
    obj['sh:property'] = entity.constraints.map(c => {
      const prop: Record<string, any> = { 'sh:path': c.path }
      if (c.minCount !== undefined) prop['sh:minCount'] = c.minCount
      if (c.maxCount !== undefined) prop['sh:maxCount'] = c.maxCount
      if (c.datatype) prop['sh:datatype'] = c.datatype
      if (c.classValue) prop['sh:class'] = c.classValue
      if (c.nodeKind) prop['sh:nodeKind'] = c.nodeKind
      if (c.hasValue) prop['sh:hasValue'] = c.hasValue
      return prop
    })
  }

  return JSON.stringify(obj, null, 2)
}

export { downloadFile } from './download'
