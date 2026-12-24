import { escapeTurtle } from '../lib/turtle-writer'
import { jsonLdContext } from './RdfContext'

const PREFIXES: Record<string, string> = { ...jsonLdContext }

type JsonObject = Record<string, unknown>

interface NodeRecord {
  id: string
  types: string[]
  properties: Map<string, RdfValue[]>
  propertyKeys: Map<string, string>
}

type RdfValue =
  | { kind: 'iri'; iri: string }
  | { kind: 'literal'; lexical: string }
  | { kind: 'blank'; properties: Array<{ predicate: string; values: RdfValue[] }> }

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function expandIri(value: string): string {
  if (/^(?:https?:|urn:)/.test(value)) return value
  if (value.startsWith('_:')) return value
  const colon = value.indexOf(':')
  if (colon <= 0) throw new Error(`[turtle] Invalid IRI or QName: ${value}`)
  const prefix = value.slice(0, colon)
  const base = PREFIXES[prefix]
  if (!base) throw new Error(`[turtle] Unknown prefix "${prefix}" in ${value}`)
  return base + value.slice(colon + 1)
}

function compactIri(value: string): string {
  const iri = expandIri(value)
  if (iri.startsWith('_:')) return iri
  let bestPrefix = ''
  let bestBase = ''
  for (const [prefix, base] of Object.entries(PREFIXES)) {
    if (iri.startsWith(base) && base.length > bestBase.length) {
      bestPrefix = prefix
      bestBase = base
    }
  }
  const local = bestPrefix ? iri.slice(bestBase.length) : ''
  if (bestPrefix && local && /^[A-Za-z0-9_][A-Za-z0-9_.:-]*[A-Za-z0-9_-]$/.test(local)) {
    return `${bestPrefix}:${local}`
  }
  if (bestPrefix && local.length === 1 && /^[A-Za-z0-9_]$/.test(local)) {
    return `${bestPrefix}:${local}`
  }
  return `<${iri}>`
}

function renderLiteral(value: unknown): string {
  if (typeof value === 'string') return `"${escapeTurtle(value)}"`
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`[turtle] Non-finite number: ${value}`)
    return String(value)
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (!isObject(value) || !('@value' in value)) {
    throw new Error(`[turtle] Unsupported literal value: ${JSON.stringify(value)}`)
  }
  const raw = value['@value']
  const language = value['@language']
  const datatype = value['@type']
  if (language !== undefined) {
    if (typeof language !== 'string' || !/^[A-Za-z]+(?:-[A-Za-z0-9]+)*$/.test(language)) {
      throw new Error(`[turtle] Invalid language tag: ${String(language)}`)
    }
    if (typeof raw !== 'string') throw new Error('[turtle] Language-tagged values must be strings')
    return `"${escapeTurtle(raw)}"@${language}`
  }
  if (datatype !== undefined) {
    if (typeof datatype !== 'string') throw new Error('[turtle] Invalid literal datatype')
    const lexical = typeof raw === 'string' ? raw : String(raw)
    return `"${escapeTurtle(lexical)}"^^${compactIri(datatype)}`
  }
  if (typeof raw !== 'string' && typeof raw !== 'number' && typeof raw !== 'boolean') {
    throw new Error('[turtle] Unsupported @value type')
  }
  if (typeof raw === 'string') return `"${escapeTurtle(raw)}"`
  return renderLiteral(raw)
}

function renderValue(value: RdfValue): string {
  if (value.kind === 'iri') return compactIri(value.iri)
  if (value.kind === 'literal') return value.lexical
  const inner = value.properties
    .map(p => `${p.predicate} ${p.values.map(renderValue).join(', ')}`)
    .join(' ;\n    ')
  return `[\n    ${inner}\n  ]`
}

function valueKey(value: RdfValue): string {
  return JSON.stringify(value)
}

class TurtleGraph {
  private readonly nodes = new Map<string, NodeRecord>()
  private readonly order: string[] = []

  addDocument(data: unknown): void {
    if (Array.isArray(data)) {
      data.forEach(item => this.addDocument(item))
      return
    }
    if (!isObject(data)) throw new Error('[turtle] JSON-LD document must be an object or array')
    if (Array.isArray(data['@graph'])) {
      for (const item of data['@graph']) this.addNode(item)
      return
    }
    this.addNode(data)
  }

  private addNode(raw: unknown): string {
    if (!isObject(raw)) throw new Error('[turtle] Expected a node object')
    const rawId = raw['@id']
    if (typeof rawId !== 'string' || !rawId) {
      throw new Error('[turtle] Node objects require an @id for valid named-node output')
    }
    const id = expandIri(rawId)
    let record = this.nodes.get(id)
    if (!record) {
      record = { id, types: [], properties: new Map(), propertyKeys: new Map() }
      this.nodes.set(id, record)
      this.order.push(id)
    }

    const types = raw['@type']
    if (typeof types === 'string') {
      this.addType(record, types)
    } else if (Array.isArray(types)) {
      for (const type of types) {
        if (typeof type !== 'string') throw new Error('[turtle] @type values must be strings')
        this.addType(record, type)
      }
    }

    for (const [key, value] of Object.entries(raw)) {
      if (key === '@id' || key === '@type' || key === '@context') continue
      if (key.startsWith('@')) continue
      if (value === undefined || value === null) continue
      const predicate = compactIri(key)
      const values = this.convertValues(value)
      if (!values.length) continue
      const existingKey = record.propertyKeys.get(predicate)
      if (!existingKey) {
        record.propertyKeys.set(predicate, key)
        record.properties.set(predicate, values)
        continue
      }
      const existing = record.properties.get(predicate)!
      const seen = new Set(existing.map(valueKey))
      for (const next of values) {
        const k = valueKey(next)
        if (!seen.has(k)) {
          existing.push(next)
          seen.add(k)
        }
      }
    }
    return id
  }

  private addType(record: NodeRecord, type: string): void {
    const expanded = expandIri(type)
    if (!record.types.includes(expanded)) record.types.push(expanded)
  }

  private convertValues(value: unknown): RdfValue[] {
    if (Array.isArray(value)) return value.flatMap(item => this.convertValues(item))
    if (value === null || value === undefined) return []
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return [{ kind: 'literal', lexical: renderLiteral(value) }]
    }
    if (!isObject(value)) throw new Error(`[turtle] Unsupported value: ${JSON.stringify(value)}`)
    if ('@value' in value) {
      return [{ kind: 'literal', lexical: renderLiteral(value) }]
    }
    if ('@id' in value) {
      const keys = Object.keys(value)
      if (keys.length === 1 || (keys.length === 2 && '@type' in value)) {
        const id = expandIri(String(value['@id']))
        if (keys.length === 2) this.addNode(value)
        return [{ kind: 'iri', iri: id }]
      }
      return [{ kind: 'iri', iri: this.addNode(value) }]
    }
    const properties: Array<{ predicate: string; values: RdfValue[] }> = []
    for (const [key, nested] of Object.entries(value)) {
      if (key === '@type' || key.startsWith('@')) continue
      const values = this.convertValues(nested)
      if (values.length) properties.push({ predicate: compactIri(key), values })
    }
    return [{ kind: 'blank', properties }]
  }

  render(): string {
    const prefixLines = Object.entries(PREFIXES)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([prefix, uri]) => `@prefix ${prefix}: <${uri}> .`)
      .join('\n')

    const blocks = this.order.map((id) => {
      const record = this.nodes.get(id)!
      const clauses: string[] = []
      if (record.types.length) {
        clauses.push(`  a ${record.types.map(type => compactIri(type)).join(',\n      ')}`)
      }
      for (const [predicate, values] of record.properties) {
        clauses.push(`  ${predicate} ${values.map(renderValue).join(',\n      ')}`)
      }
      if (!clauses.length) return null
      const subject = id.startsWith('_:') ? id : compactIri(id)
      return `${subject} ${clauses.join(' ;\n')} .`
    }).filter((block): block is string => Boolean(block))

    return `${prefixLines}\n\n${blocks.join('\n\n')}\n`
  }
}

export const TurtleSerializer = {
  fromJsonLd(data: Record<string, unknown>): string {
    const graph = new TurtleGraph()
    graph.addDocument(data)
    return graph.render()
  },
}
