import { ref, shallowRef } from 'vue'
import { getPartMeta } from '../data/PartRegistry'
import { SearchEngine } from '../lib/SearchEngine'
import type { SearchResult, SearchDomain } from '../lib/SearchEngine'
import type { OntologyEntityData } from '../data/ontologyViewModel'
import { foldText } from '../lib/text'

export type { SearchResult, SearchDomain } from '../lib/SearchEngine'
export { MATCH_LABELS } from '../lib/SearchEngine'

export interface OntologySearchResult {
  kind: 'ontology'
  slug: string
  qname: string
  label: string
  type: string
  description: string
}

export type CombinedSearchResult = (SearchResult & { kind: 'entry' }) | OntologySearchResult

let enginePromise: Promise<SearchEngine> | null = null
let ontologyEntities: readonly OntologyEntityData[] | null = null

function loadEngine(): Promise<SearchEngine> {
  if (!enginePromise) {
    enginePromise = Promise.all([
      import('../data/generated/domain-index'),
      import('../data/generated/ontology'),
    ]).then(([{ quantitiesIndex, mathIndex }, { ontologyEntities: entities }]) => {
      ontologyEntities = entities as readonly OntologyEntityData[]
      return new SearchEngine(
        [...(quantitiesIndex as unknown[]), ...(mathIndex as unknown[])] as never,
        getPartMeta,
      )
    })
  }
  return enginePromise
}

function searchOntologyEntities(query: string, limit: number): OntologySearchResult[] {
  if (!ontologyEntities) return []
  const q = foldText(query).trim()
  if (!q) return []
  const hits: OntologySearchResult[] = []
  for (const e of ontologyEntities) {
    if (e.type === 'ontology' || e.ontology === 'external') continue
    const hay = foldText(`${e.label} ${e.qname} ${e.description ?? ''}`)
    if (!hay.includes(q)) continue
    hits.push({
      kind: 'ontology',
      slug: e.slug,
      qname: e.qname,
      label: e.label,
      type: e.type,
      description: e.description ?? '',
    })
    if (hits.length >= limit) break
  }
  return hits
}

export const searchOpen = ref(false)
export const searchQuery = ref('')
export const searchDomain = ref<SearchDomain>('all')
export const searchResults = shallowRef<CombinedSearchResult[]>([])
export const searchLoading = ref(false)

let previouslyFocused: HTMLElement | null = null
let searchRequestId = 0

export async function performSearch(query: string) {
  const requestId = ++searchRequestId
  if (!query.trim()) {
    searchResults.value = []
    searchLoading.value = false
    return
  }
  searchLoading.value = true
  const domain = searchDomain.value
  const engine = await loadEngine()
  if (requestId !== searchRequestId) return
  const entries: CombinedSearchResult[] = engine
    .search(query, domain)
    .map(r => ({ ...r, kind: 'entry' as const }))
  const ontology: OntologySearchResult[] =
    domain === 'ontology'
      ? searchOntologyEntities(query, 30)
      : domain === 'all'
        ? searchOntologyEntities(query, 6)
        : []
  if (requestId !== searchRequestId) return
  searchResults.value = [...entries, ...ontology].slice(0, 30)
  searchLoading.value = false
}

export function matchLabel(field: string): string {
  return SearchEngine.matchLabel(field)
}

export function openSearch() {
  searchRequestId++
  if (typeof document !== 'undefined') {
    const active = document.activeElement
    previouslyFocused = active instanceof HTMLElement && active !== document.body ? active : null
  }
  searchOpen.value = true
  searchQuery.value = ''
  searchResults.value = []
  searchLoading.value = false
}

export function closeSearch() {
  searchRequestId++
  searchOpen.value = false
  searchLoading.value = false
  if (previouslyFocused?.isConnected) previouslyFocused.focus()
  previouslyFocused = null
}
