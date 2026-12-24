import { SITE_URL } from '../site.config'

const BASE_PATH = '/isq-smart/'

export function siteUrl(path: string): string {
  const normal = path.startsWith('/') ? path : `/${path}`
  const withBase = normal.startsWith(BASE_PATH) ? normal : `${BASE_PATH}${normal.replace(/^\//, '')}`
  return new URL(withBase, SITE_URL).href
}

export function breadcrumbList(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  }
}

export function collectionPage(input: {
  name: string
  description: string
  path: string
  locale: 'en' | 'fr'
  items?: { name: string; path: string }[]
}): Record<string, unknown> {
  const page: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: siteUrl(input.path),
    inLanguage: input.locale,
  }
  if (input.items?.length) {
    page.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: input.items.length,
      itemListElement: input.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: siteUrl(item.path),
      })),
    }
  }
  return page
}

export function definedTerm(input: {
  name: string
  description?: string
  path: string
  termCode?: string
  locale: 'en' | 'fr'
  set?: { name: string; path: string }
  sameAs?: string
  propertyName?: string
  propertyValue?: string
}): Record<string, unknown> {
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: input.name,
    url: siteUrl(input.path),
    inLanguage: input.locale,
  }
  if (input.description) node.description = input.description
  if (input.termCode) node.termCode = input.termCode
  if (input.sameAs) node.sameAs = input.sameAs
  if (input.set) {
    node.inDefinedTermSet = {
      '@type': 'DefinedTermSet',
      name: input.set.name,
      url: siteUrl(input.set.path),
    }
  }
  if (input.propertyName && input.propertyValue) {
    node.additionalProperty = {
      '@type': 'PropertyValue',
      name: input.propertyName,
      value: input.propertyValue,
    }
  }
  return node
}

export function creativeWork(input: {
  name: string
  description?: string
  path: string
  identifier?: string
  publisher?: string
  locale: 'en' | 'fr'
}): Record<string, unknown> {
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: input.name,
    url: siteUrl(input.path),
    inLanguage: input.locale,
  }
  if (input.description) node.description = input.description
  if (input.identifier) node.identifier = input.identifier
  if (input.publisher) {
    node.publisher = {
      '@type': 'Organization',
      name: input.publisher,
    }
  }
  return node
}

export function webPage(input: {
  name: string
  description: string
  path: string
  locale: 'en' | 'fr'
  type?: string
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': input.type ?? 'WebPage',
    name: input.name,
    description: input.description,
    url: siteUrl(input.path),
    inLanguage: input.locale,
  }
}
