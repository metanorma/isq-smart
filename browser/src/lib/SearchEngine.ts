import type { PartMeta, Domain } from '../data/types'
import { foldText } from './text'

export interface SearchIndexItem {
  i: string
  n: string
  t: string
  s: string[]
  u: string[]
  p: string
  d: string
  fn?: string
  fd?: string
}

export interface SearchResult {
  id: string
  num: string
  name: string
  frenchName?: string
  symbols: string[]
  unitSymbols: string[]
  partKey: string
  partTitle: string
  partDomain: string
  matchField: string
}

export type SearchDomain = 'all' | Domain | 'ontology'

const MATCH_FIELDS = ['number', 'name', 'symbol', 'definition', 'unit'] as const
export type MatchField = typeof MATCH_FIELDS[number]

export const MATCH_LABELS: Record<MatchField, string> = {
  number: 'Number',
  name: 'Name',
  symbol: 'Symbol',
  definition: 'Definition',
  unit: 'Unit',
}

const MAX_RESULTS = 30

type ScoreField = 't' | 'fn' | 'n' | 's' | 'u' | 'd' | 'fd'

const FIELD_WEIGHTS: Record<ScoreField, number> = {
  t: 10,
  fn: 9,
  n: 9,
  s: 8,
  u: 7,
  d: 4,
  fd: 3,
}

const FIELD_TO_MATCH: Record<ScoreField, MatchField> = {
  t: 'name',
  fn: 'name',
  n: 'number',
  s: 'symbol',
  u: 'unit',
  d: 'definition',
  fd: 'definition',
}

function matchQuality(field: string, query: string): number {
  if (!field) return 0
  if (field === query) return 1000
  if (field.startsWith(query)) return 800
  const index = field.indexOf(query)
  if (index === -1) return 0
  return index > 0 && /[\s,;:()\-/]/.test(field[index - 1]) ? 600 : 400
}

interface IndexedItem extends SearchIndexItem {
  _n: string
  _t: string
  _fn: string
  _s: string[]
  _u: string[]
  _d: string
  _fd: string
}

function indexItem(item: SearchIndexItem): IndexedItem {
  return {
    ...item,
    d: item.d ?? '',
    _n: foldText(item.n),
    _t: foldText(item.t),
    _fn: foldText(item.fn ?? ''),
    _s: item.s.map(foldText),
    _u: item.u.map(foldText),
    _d: foldText(item.d ?? ''),
    _fd: foldText(item.fd ?? ''),
  }
}

function scoreItem(item: IndexedItem, query: string): { score: number; field: string } {
  let bestScore = 0
  let bestField = ''
  const fields: [ScoreField, string | string[]][] = [
    ['t', item._t],
    ['fn', item._fn],
    ['n', item._n],
    ['s', item._s],
    ['u', item._u],
    ['d', item._d],
    ['fd', item._fd],
  ]
  for (const [key, value] of fields) {
    const values = Array.isArray(value) ? value : [value]
    let quality = 0
    for (const candidate of values) {
      const q = matchQuality(candidate, query)
      if (q > quality) quality = q
    }
    if (!quality) continue
    const score = quality * FIELD_WEIGHTS[key]
    if (score > bestScore) {
      bestScore = score
      bestField = FIELD_TO_MATCH[key]
    }
  }
  return { score: bestScore, field: bestField }
}

export class SearchEngine {
  private readonly items: IndexedItem[]
  private readonly partMetaLookup: (partKey: string) => PartMeta | undefined

  constructor(
    rawItems: readonly SearchIndexItem[],
    partMetaLookup: (partKey: string) => PartMeta | undefined,
  ) {
    this.items = rawItems.map(indexItem)
    this.partMetaLookup = partMetaLookup
  }

  search(query: string, domain: SearchDomain = 'all'): SearchResult[] {
    const q = foldText(query).trim()
    if (!q) return []

    const scored: { item: IndexedItem; meta: PartMeta; score: number; field: string }[] = []
    for (const item of this.items) {
      const meta = this.partMetaLookup(item.p)
      if (!meta) continue
      if (domain !== 'all' && meta.domain !== domain) continue
      const { score, field } = scoreItem(item, q)
      if (score > 0) scored.push({ item, meta, score, field })
    }
    scored.sort((a, b) => b.score - a.score)

    return scored.slice(0, MAX_RESULTS).map(({ item, meta, field }) => ({
      id: item.i,
      num: item.n,
      name: item.t,
      frenchName: item.fn,
      symbols: item.s,
      unitSymbols: item.u,
      partKey: item.p,
      partTitle: meta.title,
      partDomain: meta.domain,
      matchField: field,
    }))
  }

  static matchLabel(field: string): string {
    return MATCH_LABELS[field as MatchField] ?? ''
  }
}
