import type { Lang } from './index'

export type Locale = Lang

export const LOCALES: readonly Locale[] = ['en', 'fr'] as const

const STATIC_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'svg', 'ico', 'webp', 'avif', 'gif',
  'css', 'js', 'mjs', 'map', 'wasm',
  'json', 'jsonld', 'ttl', 'rdf', 'xml', 'txt', 'csv',
  'pdf', 'html', 'webmanifest', 'woff', 'woff2', 'ttf', 'otf',
  'pptx', 'xlsx', 'zip',
])

const STATIC_PREFIXES = [
  '/_astro',
  '/api',
  '/deck',
  '/exports',
  '/fonts',
  '/img',
  '/ontologies',
]

function normaliseBase(base: string): string {
  if (!base) return '/'
  return base.endsWith('/') ? base : `${base}/`
}

function splitSuffix(path: string): [string, string] {
  const index = path.search(/[?#]/)
  return index === -1 ? [path, ''] : [path.slice(0, index), path.slice(index)]
}

/** Remove the configured deployment base path from an absolute pathname. */
export function stripBasePath(pathname: string, base: string = import.meta.env?.BASE_URL ?? '/'): string {
  const [pathPart, suffix] = splitSuffix(pathname)
  const normalBase = normaliseBase(base)
  let relative = pathPart
  if (normalBase !== '/') {
    const bareBase = normalBase.slice(0, -1)
    if (relative === bareBase) relative = '/'
    else if (relative.startsWith(normalBase)) relative = `/${relative.slice(normalBase.length)}`
  }
  if (!relative.startsWith('/')) relative = `/${relative}`
  return relative + suffix
}

/** Detect the locale from a URL pathname, with or without the deployment base. */
export function localeFromPath(pathname: string, base?: string): Locale {
  const relative = stripBasePath(pathname, base)
  const [pathPart] = splitSuffix(relative)
  return pathPart === '/fr' || pathPart.startsWith('/fr/') ? 'fr' : 'en'
}

/** Return a base-relative path prefixed for the requested locale. */
export function localizePath(path: string, locale: Locale): string {
  const [pathPart, suffix] = splitSuffix(path)
  const normal = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  if (locale === 'en') return normal + suffix
  if (normal === '/fr' || normal.startsWith('/fr/')) return normal + suffix
  const localized = normal === '/' ? '/fr/' : `/fr${normal}`
  return localized + suffix
}

/** Remove a leading /fr prefix from a base-relative path. */
export function stripLocaleFromPath(path: string): string {
  const [pathPart, suffix] = splitSuffix(path)
  if (pathPart === '/fr') return '/' + suffix
  if (pathPart.startsWith('/fr/')) return (pathPart.slice(3) || '/') + suffix
  return path
}

/** Return the same page pathname in the requested locale, preserving the deployment base. */
export function alternateLocalePath(pathname: string, locale: Locale, base: string = import.meta.env?.BASE_URL ?? '/'): string {
  const relative = stripBasePath(pathname, base)
  const stripped = stripLocaleFromPath(relative)
  const localized = localizePath(stripped, locale)
  const normalBase = normaliseBase(base)
  if (normalBase === '/') return localized
  return `${normalBase}${localized.replace(/^\//, '')}`
}

/** Whether an asset()-style pathname points at an HTML page route. */
export function isLocalizablePagePath(path: string): boolean {
  const [pathPart] = splitSuffix(path)
  if (!pathPart.startsWith('/')) return false
  if (pathPart === '/fr' || pathPart.startsWith('/fr/')) return false
  if (STATIC_PREFIXES.some(prefix => pathPart === prefix || pathPart.startsWith(`${prefix}/`))) return false
  const lastSegment = pathPart.split('/').filter(Boolean).pop() ?? ''
  const dot = lastSegment.lastIndexOf('.')
  if (dot > 0) {
    const ext = lastSegment.slice(dot + 1).toLowerCase()
    if (STATIC_EXTENSIONS.has(ext)) return false
  }
  return true
}

/** Prefix a page path for the active locale while leaving assets/files untouched. */
export function localizeAssetPath(path: string, locale: Locale): string {
  if (locale === 'en' || !isLocalizablePagePath(path)) return path
  return localizePath(path, locale)
}

const STORAGE_KEY = Symbol.for('isq.localeStorage')

interface LocaleStore {
  getStore(): Locale | undefined
}

export function setServerLocaleStore(store: LocaleStore): void {
  ;(globalThis as Record<symbol, unknown>)[STORAGE_KEY] = store
}

/** Active locale for the current request (browser) or prerender (server). */
export function getRequestLocale(): Locale {
  if (typeof window !== 'undefined' && typeof window.location !== 'undefined') {
    return localeFromPath(window.location.pathname)
  }
  const store = (globalThis as Record<symbol, unknown>)[STORAGE_KEY] as LocaleStore | undefined
  return store?.getStore() ?? 'en'
}
