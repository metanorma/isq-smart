import { describe, expect, it } from 'vitest'
import {
  alternateLocalePath,
  getRequestLocale,
  isLocalizablePagePath,
  localeFromPath,
  localizeAssetPath,
  localizePath,
  stripBasePath,
  stripLocaleFromPath,
} from '../locale'

describe('locale routing helpers', () => {
  it('detects French routes with and without the deployment base', () => {
    expect(localeFromPath('/fr')).toBe('fr')
    expect(localeFromPath('/fr/')).toBe('fr')
    expect(localeFromPath('/fr/quantities/part-3')).toBe('fr')
    expect(localeFromPath('/isq-smart/fr/quantities', '/isq-smart/')).toBe('fr')
    expect(localeFromPath('/isq-smart/quantities', '/isq-smart/')).toBe('en')
    expect(localeFromPath('/fraternity')).toBe('en')
  })

  it('strips and localizes paths preserving query and hash', () => {
    expect(stripBasePath('/isq-smart/quantities?q=1#top', '/isq-smart/')).toBe('/quantities?q=1#top')
    expect(stripLocaleFromPath('/fr/quantities?a=1')).toBe('/quantities?a=1')
    expect(localizePath('/', 'fr')).toBe('/fr/')
    expect(localizePath('/quantities', 'fr')).toBe('/fr/quantities')
    expect(localizePath('/quantities#mass', 'fr')).toBe('/fr/quantities#mass')
    expect(localizePath('/fr/quantities', 'fr')).toBe('/fr/quantities')
  })

  it('computes alternate locale paths with the base preserved', () => {
    expect(alternateLocalePath('/isq-smart/quantities/part-3', 'fr', '/isq-smart/'))
      .toBe('/isq-smart/fr/quantities/part-3')
    expect(alternateLocalePath('/isq-smart/fr/quantities/part-3', 'en', '/isq-smart/'))
      .toBe('/isq-smart/quantities/part-3')
    expect(alternateLocalePath('/isq-smart/fr/', 'en', '/isq-smart/')).toBe('/isq-smart/')
    expect(alternateLocalePath('/isq-smart/', 'fr', '/isq-smart/')).toBe('/isq-smart/fr/')
  })

  it('only prefixes HTML page paths, not assets, RDF exports or ids with dots', () => {
    expect(isLocalizablePagePath('/quantities/part-4/t4-1')).toBe(true)
    expect(isLocalizablePagePath('/quantities/part-4/t4-1.1')).toBe(true)
    expect(isLocalizablePagePath('/img/logo.svg')).toBe(false)
    expect(isLocalizablePagePath('/_astro/app.js')).toBe(false)
    expect(isLocalizablePagePath('/ontologies/isq.ttl')).toBe(false)
    expect(isLocalizablePagePath('/quantities/part-4/t4-1.jsonld')).toBe(false)
    expect(isLocalizablePagePath('/quantities/part-4/t4-1.ttl')).toBe(false)
    expect(isLocalizablePagePath('/fr/quantities')).toBe(false)
    expect(localizeAssetPath('/quantities', 'fr')).toBe('/fr/quantities')
    expect(localizeAssetPath('/units/metre', 'fr')).toBe('/fr/units/metre')
    expect(localizeAssetPath('/img/logo.svg', 'fr')).toBe('/img/logo.svg')
    expect(localizeAssetPath('/quantities', 'en')).toBe('/quantities')
  })

  it('resolves the active request locale in a browser environment', () => {
    window.history.replaceState({}, '', '/fr/quantities')
    expect(getRequestLocale()).toBe('fr')
    window.history.replaceState({}, '', '/quantities')
    expect(getRequestLocale()).toBe('en')
  })
})
