/**
 * Typed, read-only model over the UnitsDB YAML data (units, quantities,
 * dimensions, prefixes). All dimension resolution in the build pipeline goes
 * through this model rather than hand-maintained unit tables.
 */

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { load as yamlLoad } from 'js-yaml'
import {
  BASE_DIMENSIONS,
  cleanVector,
  formatVector,
  mergeVector,
  scaleVector,
  slugifyVector,
  vectorNotationKey,
  type BaseDimensionKey,
  type DimensionVector,
} from './DimensionVector'
import type {
  DimensionsYaml,
  QuantitiesYaml,
  UnitsmlDimension,
  UnitsmlQuantity,
  UnitsmlUnit,
  UnitsmlUnitSystem,
  UnitsmlYaml,
  UnitSystemsYaml,
} from '../stages/types'

export interface UnitsDbPrefix {
  base?: number
  power?: number
  names?: { value: string; lang: string }[]
  short?: string
  symbols?: { ascii?: string; unicode?: string; id?: string }[]
}

interface PrefixesYaml {
  prefixes: UnitsDbPrefix[]
}

export interface UnitsDbDimensionModel {
  nistId: string
  unitsmlId: string
  slug: string
  shortName: string
  name: string
  dimensionless: boolean
  vector: DimensionVector
  vectorNotation: string
  raw: UnitsmlDimension
}

export interface UnitsDbQuantityModel {
  nistId: string
  unitsmlId: string
  shortName: string
  nameEn: string
  nameFr?: string
  dimension: UnitsDbDimensionModel | null
  dimensionRef?: string
  raw: UnitsmlQuantity
}

export interface UnitsDbUnitModel {
  id: string
  status?: string
  shortName: string
  nameFr?: string
  names: string[]
  symbols: string[]
  vector: DimensionVector | null
  vectorNotation: string
  dimension: UnitsDbDimensionModel | null
  raw: UnitsmlUnit
}

export interface IsoUnitRef {
  en: string
  fr?: string
  symbol?: string[]
}

interface Token {
  type: 'unit' | 'number' | 'op'
  value: string
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/metre/g, 'meter')
    .replace(/litre/g, 'liter')
    .replace(/gramme/g, 'gram')
    .trim()
}

function normalizeWords(value: string): string[] {
  return normalizeName(value)
    .replace(/[^a-z0-9°]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function refTypeFor(id: string): string {
  return id.startsWith('us:') ? 'unitsml' : 'nist'
}

function idKey(type: string, id: string): string {
  return `${type}:${id}`
}

function identifierOf(raw: { identifiers?: { type: string; id: string }[] }, type: string): string | undefined {
  return raw.identifiers?.find(i => i.type === type)?.id
}

function englishName(names: { value: string; lang: string }[] | undefined): string {
  const list = names ?? []
  return list.find(n => n.lang === 'en')?.value
    ?? list.find(n => n.lang?.startsWith('en'))?.value
    ?? list[0]?.value
    ?? ''
}

function frenchName(names: { value: string; lang: string }[] | undefined): string | undefined {
  return (names ?? []).find(n => n.lang === 'fr')?.value
}

function unitVectorFromRefs(
  unit: UnitsmlUnit,
  quantityById: Map<string, UnitsmlQuantity>,
  dimensionById: Map<string, UnitsmlDimension>,
): DimensionVector | null {
  const refs = unit.quantity_references ?? []
  const ordered = [...refs.filter(r => r.primary), ...refs.filter(r => !r.primary)]
  for (const ref of ordered) {
    const quantity = quantityById.get(idKey(ref.type, ref.id))
    if (!quantity) continue
    const dimRef = quantity.dimension_reference
    const dimension = dimensionById.get(idKey(dimRef.type, dimRef.id))
    if (!dimension) continue
    return dimensionVector(dimension)
  }
  return null
}

function dimensionVector(dimension: UnitsmlDimension): DimensionVector {
  const out: DimensionVector = {}
  for (const { key } of BASE_DIMENSIONS) {
    const entry = dimension[key] as { power?: number } | undefined
    if (entry?.power) out[key] = entry.power
  }
  return out
}

function readRequiredYaml<T extends { schema_version?: string }>(path: string, file: string): T {
  if (!existsSync(path)) {
    throw new Error(`[unitsdb] Missing required input ${file} at ${path}`)
  }
  let parsed: unknown
  try {
    parsed = yamlLoad(readFileSync(path, 'utf-8'))
  } catch (error) {
    throw new Error(`[unitsdb] Invalid YAML in ${file} at ${path}: ${(error as Error).message}`)
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`[unitsdb] ${file} at ${path} did not contain a YAML mapping`)
  }
  const record = parsed as { schema_version?: unknown }
  if (typeof record.schema_version !== 'string' || !record.schema_version.trim()) {
    throw new Error(`[unitsdb] Missing schema_version in ${file} at ${path}`)
  }
  const [major, minor] = record.schema_version.split('.').map(Number)
  if (major !== 2 || !Number.isFinite(minor) || minor < 2) {
    throw new Error(`[unitsdb] Unsupported schema_version ${record.schema_version} in ${file} at ${path}`)
  }
  return parsed as T
}

function assertConsistentSchemaVersion(files: { file: string; schema_version?: string }[], dir: string): void {
  const versions = new Set(files.map(entry => entry.schema_version))
  if (versions.size > 1) {
    throw new Error(`[unitsdb] Inconsistent schema_version values in ${dir}: ${files.map(entry => `${entry.file}=${entry.schema_version}`).join(', ')}`)
  }
}

const SUPERSCRIPT_TO_DIGIT: Record<string, string> = {
  '⁻': '-', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
}

function preprocessExpression(expression: string): string {
  let value = expression.trim()
  const wrapped = value.match(/^stem:\[([\s\S]*)\]$/)
  if (wrapped) value = wrapped[1]
  value = value
    .replace(/"/g, '')
    .replace(/\/\//g, '/')
    .replace(/[·×]/g, '*')
    .replace(/\{([^{}]*)\}/g, '($1)')
    .replace(/unitsml\(([^)]*)\)/g, '($1)')
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, run => `^${run.split('').map(ch => SUPERSCRIPT_TO_DIGIT[ch] ?? ch).join('')}`)
    .trim()
  return value
}

function tokenize(expression: string): Token[] | null {
  const tokens: Token[] = []
  let i = 0
  while (i < expression.length) {
    const ch = expression[i]!
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if ('*/^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i++
      continue
    }
    if (ch === '-' && /[0-9]/.test(expression[i + 1] ?? '')) {
      tokens.push({ type: 'number', value: '-' })
      tokens.push({ type: 'number', value: expression[i + 1]! })
      i += 2
      continue
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1
      while (j < expression.length && /[0-9.]/.test(expression[j]!)) j++
      tokens.push({ type: 'number', value: expression.slice(i, j) })
      i = j
      continue
    }
    let j = i
    while (j < expression.length && !/[\s*/^()]/.test(expression[j]!)) j++
    const unit = expression.slice(i, j)
    if (!unit) return null
    tokens.push({ type: 'unit', value: unit })
    i = j
  }
  return tokens
}

export class UnitsDbModel {
  readonly units: UnitsDbUnitModel[]
  readonly dimensions: UnitsDbDimensionModel[]
  readonly quantities: UnitsDbQuantityModel[]

  private readonly unitsByName = new Map<string, UnitsDbUnitModel[]>()
  private readonly unitsBySymbol = new Map<string, UnitsDbUnitModel[]>()
  private readonly dimensionsByNotation = new Map<string, UnitsDbDimensionModel[]>()
  private readonly quantitiesByDimension = new Map<string, UnitsDbQuantityModel[]>()
  private readonly dimensionQuantityCounts = new Map<UnitsDbDimensionModel, number>()
  private readonly prefixes: string[]
  private readonly unitSystems: Map<string, UnitsmlUnitSystem>

  constructor(data: {
    units?: UnitsmlUnit[]
    quantities?: UnitsmlQuantity[]
    dimensions?: UnitsmlDimension[]
    prefixes?: UnitsDbPrefix[]
    unitSystems?: UnitsmlUnitSystem[]
  }) {
    const rawQuantities = data.quantities ?? []
    const rawDimensions = data.dimensions ?? []
    const rawUnits = data.units ?? []

    const dimensionById = new Map<string, UnitsmlDimension>()
    for (const dim of rawDimensions) {
      for (const ident of dim.identifiers ?? []) {
        dimensionById.set(idKey(ident.type, ident.id), dim)
      }
    }

    this.dimensions = rawDimensions.map(raw => {
      const vector = dimensionVector(raw)
      const vectorNotation = formatVector(vector)
      return {
        nistId: identifierOf(raw, 'nist') ?? '',
        unitsmlId: identifierOf(raw, 'unitsml') ?? '',
        slug: raw.short.replace(/[^a-z0-9_]/gi, '-').toLowerCase(),
        shortName: raw.short,
        name: englishName(raw.names) || raw.short,
        dimensionless: Boolean(raw.dimensionless) || vectorNotation === '',
        vector,
        vectorNotation,
        raw,
      }
    })
    const dimensionModelById = new Map<string, UnitsDbDimensionModel>()
    rawDimensions.forEach((raw, index) => {
      const model = this.dimensions[index]!
      for (const ident of raw.identifiers ?? []) {
        dimensionModelById.set(idKey(ident.type, ident.id), model)
      }
    })

    const rawQuantityById = new Map<string, UnitsmlQuantity>()
    for (const q of rawQuantities) {
      for (const ident of q.identifiers ?? []) rawQuantityById.set(idKey(ident.type, ident.id), q)
    }

    this.quantities = rawQuantities.map(raw => {
      const dimRef = raw.dimension_reference
      const dimension = dimensionModelById.get(idKey(dimRef.type, dimRef.id)) ?? null
      return {
        nistId: identifierOf(raw, 'nist') ?? '',
        unitsmlId: identifierOf(raw, 'unitsml') ?? '',
        shortName: raw.short,
        nameEn: englishName(raw.names) || raw.short,
        nameFr: frenchName(raw.names),
        dimension,
        dimensionRef: dimension?.unitsmlId || (dimRef ? idKey(dimRef.type, dimRef.id) : undefined),
        raw,
      }
    })

    this.units = rawUnits.map(raw => {
      const vector = unitVectorFromRefs(raw, rawQuantityById, dimensionById)
      const vectorNotation = vector ? formatVector(vector) : ''
      const dimension = vector
        ? this.findDimensionForVector(vector)
        : undefined
      return {
        id: identifierOf(raw, 'unitsml') ?? identifierOf(raw, 'nist') ?? raw.short,
        status: raw.status,
        shortName: raw.short,
        nameFr: frenchName(raw.names),
        names: (raw.names ?? []).map(n => n.value).filter(Boolean),
        symbols: (raw.symbols ?? []).flatMap(s => [s.ascii, s.unicode, s.id]).filter((v): v is string => Boolean(v)),
        vector,
        vectorNotation,
        dimension: dimension ?? null,
        raw,
      }
    })

    for (const unit of this.units) {
      for (const name of unit.names) {
        const key = normalizeName(name)
        const list = this.unitsByName.get(key) ?? []
        list.push(unit)
        this.unitsByName.set(key, list)
      }
      for (const symbol of unit.symbols) {
        const list = this.unitsBySymbol.get(symbol) ?? []
        if (!list.includes(unit)) list.push(unit)
        this.unitsBySymbol.set(symbol, list)
      }
    }

    for (const dim of this.dimensions) {
      const key = vectorNotationKey(dim.vectorNotation)
      const list = this.dimensionsByNotation.get(key) ?? []
      list.push(dim)
      this.dimensionsByNotation.set(key, list)
    }

    for (const quantity of this.quantities) {
      if (!quantity.dimension) continue
      const key = vectorNotationKey(quantity.dimension.vectorNotation)
      const list = this.quantitiesByDimension.get(key) ?? []
      list.push(quantity)
      this.quantitiesByDimension.set(key, list)
      this.dimensionQuantityCounts.set(quantity.dimension, (this.dimensionQuantityCounts.get(quantity.dimension) ?? 0) + 1)
    }

    this.unitSystems = new Map()
    for (const system of data.unitSystems ?? []) {
      const refs = [system.short, ...system.identifiers?.flatMap(i => [i.id, idKey(i.type, i.id)]) ?? []]
      for (const ref of refs) if (ref) this.unitSystems.set(ref.toLowerCase(), system)
    }

    this.prefixes = (data.prefixes ?? [])
      .flatMap(prefix => [
        ...(prefix.symbols ?? []).flatMap(s => [s.ascii, s.unicode, s.id]),
        prefix.short,
      ])
      .filter((v): v is string => Boolean(v) && v !== 'none')
      .sort((a, b) => b.length - a.length)
  }

  static load(unitsdbDir: string): UnitsDbModel {
    const unitsYaml = readRequiredYaml<UnitsmlYaml>(resolve(unitsdbDir, 'units.yaml'), 'units.yaml')
    const quantitiesYaml = readRequiredYaml<QuantitiesYaml>(resolve(unitsdbDir, 'quantities.yaml'), 'quantities.yaml')
    const dimensionsYaml = readRequiredYaml<DimensionsYaml>(resolve(unitsdbDir, 'dimensions.yaml'), 'dimensions.yaml')
    const prefixesYaml = readRequiredYaml<PrefixesYaml & { schema_version?: string }>(resolve(unitsdbDir, 'prefixes.yaml'), 'prefixes.yaml')
    const unitSystemsPath = resolve(unitsdbDir, 'unit_systems.yaml')
    const unitSystemsYaml = existsSync(unitSystemsPath)
      ? readRequiredYaml<UnitSystemsYaml>(unitSystemsPath, 'unit_systems.yaml')
      : undefined
    assertConsistentSchemaVersion([
      { file: 'units.yaml', schema_version: unitsYaml.schema_version },
      { file: 'quantities.yaml', schema_version: quantitiesYaml.schema_version },
      { file: 'dimensions.yaml', schema_version: dimensionsYaml.schema_version },
      { file: 'prefixes.yaml', schema_version: prefixesYaml.schema_version },
      ...(unitSystemsYaml ? [{ file: 'unit_systems.yaml', schema_version: unitSystemsYaml.schema_version }] : []),
    ], unitsdbDir)
    const units = unitsYaml.units
    const quantities = quantitiesYaml.quantities
    const dimensions = dimensionsYaml.dimensions
    const prefixes = prefixesYaml.prefixes
    if (!Array.isArray(units) || units.length === 0) {
      throw new Error(`[unitsdb] units.yaml at ${unitsdbDir} contains no units`)
    }
    if (!Array.isArray(quantities) || quantities.length === 0) {
      throw new Error(`[unitsdb] quantities.yaml at ${unitsdbDir} contains no quantities`)
    }
    if (!Array.isArray(dimensions) || dimensions.length === 0) {
      throw new Error(`[unitsdb] dimensions.yaml at ${unitsdbDir} contains no dimensions`)
    }
    if (!Array.isArray(prefixes)) {
      throw new Error(`[unitsdb] prefixes.yaml at ${unitsdbDir} is not a list`)
    }
    return new UnitsDbModel({ units, quantities, dimensions, prefixes, unitSystems: unitSystemsYaml?.unit_systems ?? [] })
  }

  findDimensionForVector(vector: DimensionVector): UnitsDbDimensionModel | undefined {
    const key = vectorNotationKey(formatVector(vector))
    const candidates = this.dimensionsByNotation.get(key)
    if (!candidates?.length) return undefined
    return [...candidates].sort((a, b) =>
      (this.dimensionQuantityCounts.get(b) ?? 0) - (this.dimensionQuantityCounts.get(a) ?? 0),
    )[0]
  }

  dimensionByRef(ref: string): UnitsDbDimensionModel | undefined {
    return this.dimensions.find(d => d.unitsmlId === ref || d.nistId === ref)
  }

  findUnit(name: string | undefined, symbols: string[] = []): UnitsDbUnitModel | undefined {
    if (name) {
      const exact = this.unitsByName.get(normalizeName(name))
      if (exact?.length) return this.pickCandidate(exact, name)
    }
    for (const symbol of symbols) {
      const exactSymbol = this.unitsBySymbol.get(symbol)
      if (exactSymbol?.length) return this.pickCandidate(exactSymbol, name ?? '')
    }
    return undefined
  }

  resolveUnitDimension(unit: IsoUnitRef): DimensionVector | null {
    const context = unit.en ?? unit.fr ?? ''
    for (const symbol of unit.symbol ?? []) {
      const vector = this.resolveExpression(symbol, context)
      if (vector) return vector
    }
    const byName = this.unitsByName.get(normalizeName(unit.en))
    if (byName?.length) return this.pickCandidate(byName, context).vector
    return null
  }

  resolveExpression(expression: string, contextName = ''): DimensionVector | null {
    const normalized = preprocessExpression(expression)
    if (!normalized) return null
    const tokens = tokenize(normalized)
    if (!tokens) return null
    let pos = 0
    const self = this

    const peek = () => tokens[pos]
    const next = () => tokens[pos++]

    const parseSignedInteger = (): number | null => {
      let sign = 1
      if (peek()?.type === 'number' && peek()?.value === '-') {
        next()
        sign = -1
      }
      if (peek()?.type === 'number' && /^\d+$/.test(peek()!.value)) {
        return Number(next()!.value) * sign
      }
      return null
    }

    function parseExponent(): number | null {
      if (peek()?.type !== 'op' || peek()?.value !== '^') return 1
      next()
      if (peek()?.type === 'op' && peek()?.value === '(') {
        next()
        const value = parseSignedInteger()
        if (value === null || peek()?.type !== 'op' || peek()?.value !== ')') return null
        next()
        return value
      }
      return parseSignedInteger()
    }

    function parseFactor(): DimensionVector | null {
      const token = peek()
      if (!token) return null
      let base: DimensionVector | null = null
      if (token.type === 'op' && token.value === '(') {
        next()
        base = parseExpression()
        if (!base || peek()?.type !== 'op' || peek()?.value !== ')') return null
        next()
      } else if (token.type === 'number') {
        next()
        base = {}
      } else if (token.type === 'unit') {
        next()
        if (token.value === '1') {
          base = {}
        } else {
          const resolved = self.resolveToken(token.value, contextName)
          if (!resolved) return null
          base = resolved
        }
      } else {
        return null
      }
      const exponent = parseExponent()
      if (exponent === null) return null
      return exponent === 1 ? base : scaleVector(base, exponent)
    }

    function parseTerm(): DimensionVector | null {
      const first = parseFactor()
      if (!first) return null
      const result = cleanVector({ ...first })
      while (peek() && !(peek()!.type === 'op' && (peek()!.value === '*' || peek()!.value === '/' || peek()!.value === ')'))) {
        const nextFactor = parseFactor()
        if (!nextFactor) return null
        mergeVector(result, nextFactor, 1)
      }
      return result
    }

    function parseExpression(): DimensionVector | null {
      const left = parseTerm()
      if (!left) return null
      const result = cleanVector({ ...left })
      while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
        const op = next()!.value
        const right = parseTerm()
        if (!right) return null
        mergeVector(result, right, op === '*' ? 1 : -1)
      }
      return result
    }

    const result = parseExpression()
    if (!result || pos !== tokens.length) return null
    return cleanVector(result)
  }

  private resolveToken(token: string, contextName: string): DimensionVector | null {
    const direct = this.unitsBySymbol.get(token)
    if (direct?.length) return this.pickCandidate(direct, contextName).vector
    for (const prefix of this.prefixes) {
      if (token.length <= prefix.length || !token.startsWith(prefix)) continue
      const rest = token.slice(prefix.length)
      const prefixed = this.unitsBySymbol.get(rest)
      if (prefixed?.length) return this.pickCandidate(prefixed, contextName).vector
    }
    const byName = this.unitsByName.get(normalizeName(token))
    if (byName?.length) return this.pickCandidate(byName, contextName).vector
    return null
  }

  private pickCandidate(candidates: UnitsDbUnitModel[], contextName: string): UnitsDbUnitModel {
    if (candidates.length === 1) return candidates[0]!
    const contextWords = normalizeWords(contextName)
    const contextScore = (unit: UnitsDbUnitModel): number => {
      let best = 0
      for (const name of [...unit.names, unit.shortName]) {
        const words = normalizeWords(name)
        if (!words.length) continue
        for (let i = 0; i + words.length <= contextWords.length; i++) {
          if (words.every((w, idx) => contextWords[i + idx] === w)) {
            best = Math.max(best, 1000 + words.join(' ').length)
          }
        }
      }
      return best
    }
    const contextual = candidates.map(unit => ({ unit, score: contextScore(unit) }))
    const bestContext = Math.max(...contextual.map(c => c.score))
    const contextPool = bestContext > 0 ? contextual.filter(c => c.score === bestContext).map(c => c.unit) : candidates
    const current = contextPool.filter(unit => unit.status !== 'historic' && unit.status !== 'deprecated')
    const pool = current.length ? current : contextPool
    let selected = pool[0]!
    let selectedRank = this.unitSystemRank(selected)
    for (const candidate of pool.slice(1)) {
      const rank = this.unitSystemRank(candidate)
      if (rank > selectedRank) {
        selected = candidate
        selectedRank = rank
      }
    }
    return selected
  }

  private unitSystemRank(unit: UnitsDbUnitModel): number {
    const ids = (unit.raw.unit_system_reference ?? []).map(ref => String(ref.id ?? ref.type ?? '').toLowerCase())
    const systems = ids.flatMap(id => {
      const system = this.unitSystems.get(id) ?? this.unitSystems.get(`${refTypeFor(id)}:${id}`)
      return system ? [system] : []
    })
    if (ids.some(id => id.startsWith('si-') || id.startsWith('si_') || id === 'si') || systems.some(s => s.short.toLowerCase().startsWith('si-'))) return 2
    if (systems.some(s => s.acceptable === true) || ids.some(id => id.includes('acceptable') && !id.includes('not_acceptable'))) return 1
    return 0
  }

  kindLabel(vector: DimensionVector): { en: string; fr: string } {
    const notation = formatVector(vector)
    if (!notation) return { en: 'dimensionless quantities', fr: 'grandeurs sans dimension' }
    const dim = this.findDimensionForVector(vector)
    const enName = dim?.name ?? notation
    const quantities = this.quantitiesByDimension.get(vectorNotationKey(notation)) ?? []
    const exactFr = dim
      ? quantities.find(q => normalizeName(q.nameEn) === normalizeName(dim.name) && q.nameFr)?.nameFr
      : undefined
    const baseFr = dim
      ? quantities.find(q => q.raw.quantity_type === 'base' && q.nameFr)?.nameFr
      : undefined
    const frName = exactFr ?? baseFr ?? quantities.find(q => q.nameFr)?.nameFr ?? enName
    return {
      en: dim ? `${enName}-type quantities` : `${enName} quantities`,
      fr: dim ? `grandeurs de type ${frName}` : `grandeurs ${frName}`,
    }
  }

  slugForVector(vector: DimensionVector): string {
    const notation = formatVector(vector)
    return slugifyVector(notation)
  }

  dimensionRefForVector(vector: DimensionVector): { ref?: string; slug?: string } {
    const dim = this.findDimensionForVector(vector)
    if (!dim) return {}
    return { ref: dim.unitsmlId || dim.nistId || undefined, slug: dim.slug }
  }
}
