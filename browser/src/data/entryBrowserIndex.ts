import { quantitiesIndex, mathIndex } from './generated/domain-index'
import { sectionLabel } from './partKey'
import type { DomainEntry } from './types'

export interface EntryBrowserItem {
  i: string
  n: string
  t: string
  tf: string
  s: string[]
  u: string[]
  p: string
  f: string
}

export function buildEntryBrowserIndex(domainKey: 'quantities' | 'math'): EntryBrowserItem[] {
  const entries = (domainKey === 'math' ? mathIndex : quantitiesIndex) as unknown as DomainEntry[]
  return entries.map(item => ({
    i: item.i,
    n: item.n,
    t: item.t,
    tf: item.fn || item.t,
    s: item.s,
    u: item.u,
    p: item.p,
    f: domainKey === 'math' ? sectionLabel(item.p) : item.p,
  }))
}
