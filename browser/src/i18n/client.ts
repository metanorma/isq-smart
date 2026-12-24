import { messages } from './messages'
import { MessageLookup } from './MessageLookup'
import { buildTextMatcher } from './TextMatcher'
import { LanguageStore } from './LanguageStore'
import { DomTranslator } from './DomTranslator'
import { ENG, FRA } from './Language'
import { localeFromPath } from './locale'
import type { Language } from './Language'

type Lang = 'en' | 'fr'

const byHtmlLang: Record<Lang, Language> = { en: ENG, fr: FRA }

const lookup = new MessageLookup(messages as unknown as Record<'en' | 'fr', Record<string, unknown>>)
const textMatcher = buildTextMatcher(messages as unknown as Record<string, unknown>)
const store = new LanguageStore()
const translator = new DomTranslator(lookup, textMatcher)

let observer: MutationObserver | null = null
let translateTimer: ReturnType<typeof setTimeout> | null = null

function stopObserver(): void {
  observer?.disconnect()
  observer = null
  if (translateTimer) {
    clearTimeout(translateTimer)
    translateTimer = null
  }
}

function startObserver(language: Language): void {
  stopObserver()
  if (language === ENG || typeof MutationObserver === 'undefined') return
  observer = new MutationObserver(() => {
    if (translateTimer) clearTimeout(translateTimer)
    translateTimer = setTimeout(() => {
      translator.translate(document.head, language)
      translator.translate(document.body, language)
    }, 50)
  })
  observer.observe(document.body, { childList: true, subtree: true })
}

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
  if (reload) {
    setStoredLang(lang)
    window.location.reload()
    return
  }
  const language = byHtmlLang[lang]
  stopObserver()
  document.documentElement.lang = lang
  translator.translate(document.head, language)
  translator.translate(document.body, language)
  startObserver(language)
  document.dispatchEvent(new CustomEvent('language-change', { detail: { lang } }))
}

export function initLanguage(): Lang {
  const htmlLang = getPageLang()
  const lang = byHtmlLang[htmlLang]
  document.documentElement.lang = htmlLang
  if (lang === ENG) {
    stopObserver()
    return htmlLang
  }
  requestAnimationFrame(() => {
    translator.translate(document.head, lang)
    translator.translate(document.body, lang)
    startObserver(lang)
  })
  return htmlLang
}
