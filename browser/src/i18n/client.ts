import { LanguageStore } from './LanguageStore'
import { ENG, FRA } from './Language'
import { localeFromPath } from './locale'
import type { Language } from './Language'

type Lang = 'en' | 'fr'

const byHtmlLang: Record<Lang, Language> = { en: ENG, fr: FRA }
const store = new LanguageStore()

/**
 * Static French pages are translated at build time by `build/i18n-html.ts`,
 * and Vue islands render `$t(...)` against the page locale. Keep runtime
 * switching limited to locale state/events instead of re-walking the whole DOM.
 */
export function getPageLang(): Lang {
  if (typeof window === 'undefined' || typeof window.location === 'undefined') return 'en'
  return localeFromPath(window.location.pathname)
}

export function getStoredLang(): Lang {
  return getPageLang()
}

export function setStoredLang(lang: Lang): void {
  store.set(byHtmlLang[lang])
}

export function applyLanguage(lang: Lang, reload = false): void {
  setStoredLang(lang)
  if (reload) {
    window.location.reload()
    return
  }
  document.documentElement.lang = lang
  document.dispatchEvent(new CustomEvent('language-change', { detail: { lang } }))
}

export function initLanguage(): Lang {
  const htmlLang = getPageLang()
  document.documentElement.lang = htmlLang
  return htmlLang
}
