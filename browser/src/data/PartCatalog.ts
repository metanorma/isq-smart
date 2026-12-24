import type { Domain, DomainInfo, PartMeta, PartKey } from './types'
import { SiteConfig } from '../site.config'
import { basePartKey as getBasePart } from './partKey'
import { asset } from '../lib/asset'
import {
  DOMAINS,
  PART_DOCUMENTS,
  PART_SECTIONS,
  PART_TITLES,
  publisherOf,
} from './partMetadata'
import type { PartDocument, PartSection } from './partMetadata'

export type { PartDocument, PartSection } from './partMetadata'
export { DOMAINS, PART_TITLES, publisherOf }

const DOCUMENTS: readonly PartDocument[] = PART_DOCUMENTS.filter(doc => doc.hasDocumentPage !== false)
const SECTIONS: readonly PartSection[] = PART_SECTIONS

const VISIBLE_DOCUMENTS = DOCUMENTS.filter(d => !SiteConfig.isExcluded(d.partKey))
const VISIBLE_SECTIONS = SECTIONS.filter(
  s => !SiteConfig.isExcluded(s.partKey) && !SiteConfig.isExcluded(s.parentDocument),
)

const docLookup = new Map(DOCUMENTS.map(d => [d.partKey, d]))

function sectionToPartMeta(s: PartSection): PartMeta {
  const doc = docLookup.get(s.parentDocument)
  const domain: Domain = s.parentDocument === '2' ? 'math' : 'quantities'
  return {
    domain,
    partKey: s.partKey,
    title: s.title,
    description: s.description,
    icon: s.icon,
    accent: s.accent,
    parentPart: s.parentDocument === s.partKey ? undefined : s.parentDocument,
    parentTitle: doc?.title,
  }
}

const PARTS: readonly PartMeta[] = VISIBLE_SECTIONS.map(sectionToPartMeta)
const partMap = new Map(PARTS.map(p => [p.partKey, p]))
const documentMap = new Map(VISIBLE_DOCUMENTS.map(d => [d.partKey, d]))

const partsByDomainMap = new Map<Domain, PartMeta[]>()
for (const p of PARTS) {
  let list = partsByDomainMap.get(p.domain)
  if (!list) { list = []; partsByDomainMap.set(p.domain, list) }
  list.push(p)
}

function resolveBasePartKey(partKey: string): string {
  if (partMap.has(partKey)) return partKey
  return getBasePart(partKey)
}

export const PartCatalog = {
  documents: VISIBLE_DOCUMENTS,
  sections: VISIBLE_SECTIONS,
  domains: DOMAINS,
  parts: PARTS,
  partMap,
  documentMap,
  partsByDomainMap,
  resolveBasePartKey,
  getPartDocument(partKey: string): PartDocument | undefined {
    return documentMap.get(partKey)
  },
  getAllDocuments(): readonly PartDocument[] {
    return VISIBLE_DOCUMENTS
  },
  getDomains(): DomainInfo[] {
    const activeDomains = new Set(PARTS.map(p => p.domain))
    return DOMAINS.filter(d => activeDomains.has(d.key))
  },
  getDomain(key: Domain): DomainInfo | undefined {
    return DOMAINS.find(d => d.key === key)
  },
  getPartMeta(partKey: PartKey): PartMeta | undefined {
    return partMap.get(resolveBasePartKey(partKey))
  },
  getAllParts(): PartMeta[] {
    return [...PARTS]
  },
  getPartsByDomain(domain: Domain): PartMeta[] {
    return partsByDomainMap.get(domain) ?? []
  },
  getSectionsForDocument(docKey: string): PartSection[] {
    return VISIBLE_SECTIONS.filter(s => s.parentDocument === docKey)
  },
}

