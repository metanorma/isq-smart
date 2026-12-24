import type { Domain, DomainInfo, PartMeta, PartKey } from './types'
import { SiteConfig } from '../site.config'
import { basePartKey as getBasePart } from './partKey'
import { asset } from '../lib/asset'
import { getRequestLocale, type Locale } from '../i18n/locale'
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
    titleFr: s.titleFr,
    description: s.description,
    descriptionFr: s.descriptionFr,
    icon: s.icon,
    accent: s.accent,
    parentPart: s.parentDocument === s.partKey ? undefined : s.parentDocument,
    parentTitle: doc?.title,
    parentTitleFr: doc?.shortTitleFr,
  }
}

function localizePartMeta(meta: PartMeta, locale: Locale): PartMeta {
  if (locale !== 'fr') return meta
  return {
    ...meta,
    title: meta.titleFr ?? meta.title,
    description: meta.descriptionFr ?? meta.description,
    parentTitle: meta.parentTitleFr ?? meta.parentTitle,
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
  getDomains(locale?: Locale): DomainInfo[] {
    const activeDomains = new Set(PARTS.map(p => p.domain))
    return DOMAINS.filter(d => activeDomains.has(d.key)).map(d => ({ ...d, path: asset(d.path, locale) }))
  },
  getDomain(key: Domain, locale?: Locale): DomainInfo | undefined {
    const domain = DOMAINS.find(d => d.key === key)
    return domain ? { ...domain, path: asset(domain.path, locale) } : undefined
  },
  getPartMeta(partKey: PartKey, locale: Locale = getRequestLocale()): PartMeta | undefined {
    const meta = partMap.get(resolveBasePartKey(partKey))
    return meta ? localizePartMeta(meta, locale) : undefined
  },
  getAllParts(locale: Locale = getRequestLocale()): PartMeta[] {
    return PARTS.map(meta => localizePartMeta(meta, locale))
  },
  getPartsByDomain(domain: Domain, locale: Locale = getRequestLocale()): PartMeta[] {
    return (partsByDomainMap.get(domain) ?? []).map(meta => localizePartMeta(meta, locale))
  },
  getSectionsForDocument(docKey: string): PartSection[] {
    return VISIBLE_SECTIONS.filter(s => s.parentDocument === docKey)
  },
}

