import { PartCatalog } from './PartCatalog'
import { PartRouter } from './PartRouter'
import { PartSummaryProvider } from './PartSummaryProvider'
import type { Domain, PartKey } from './types'
import type { Locale } from '../i18n/locale'

export type { PartDocument, PartSection } from './PartCatalog'
export { PartCatalog } from './PartCatalog'
export { PartRouter } from './PartRouter'
export { PartSummaryProvider } from './PartSummaryProvider'
export { publisherOf } from './PartCatalog'

export function getPartDocument(partKey: string, locale?: Locale) {
  return PartCatalog.getPartDocument(partKey, locale)
}
export function getAllDocuments(locale?: Locale) {
  return PartCatalog.getAllDocuments(locale)
}
export function getDomains(locale?: Locale) {
  return PartCatalog.getDomains(locale)
}
export function getDomain(key: Domain, locale?: Locale) {
  return PartCatalog.getDomain(key, locale)
}
export function getPartMeta(partKey: PartKey, locale?: Locale) {
  return PartCatalog.getPartMeta(partKey, locale)
}
export function getAllParts(locale?: Locale) {
  return PartCatalog.getAllParts(locale)
}
export function getPartsByDomain(domain: Domain, locale?: Locale) {
  return PartCatalog.getPartsByDomain(domain, locale)
}
export function getSectionsForDocument(docKey: string, locale?: Locale) {
  return PartCatalog.getSectionsForDocument(docKey, locale)
}

export function partUrl(partKey: PartKey): string {
  return PartRouter.partUrl(partKey)
}
export function entryUrl(partKey: PartKey, id: string): string {
  return PartRouter.entryUrl(partKey, id)
}
export function domainPath(domain: Domain): string {
  return PartRouter.domainPath(domain)
}

export function getAvailableParts(): string[] {
  return PartSummaryProvider.getAvailableParts()
}
export function getPartEntryCount(partKey: string): number {
  return PartSummaryProvider.entryCount(partKey)
}
export function isBilingual(partKey: string): boolean {
  return PartSummaryProvider.isBilingual(partKey)
}
export function getPartEditions(partKey: string): string[] {
  return PartSummaryProvider.editions(partKey)
}
