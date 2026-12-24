import { ENG } from './Language'
import type { Language } from './Language'
import type { MessageLookup } from './MessageLookup'
import type { TextMatcher } from './TextMatcher'


export class DomTranslator {
  private readonly originals = new WeakMap<Text, string>()

  constructor(
    private readonly lookup: MessageLookup,
    private readonly textMatcher: TextMatcher,
  ) {}

  translate(root: HTMLElement, lang: Language): void {
    this.translateDataI18n(root, lang)
    this.translateTextNodes(root, lang)
  }

  private translateDataI18n(root: HTMLElement, lang: Language): void {
    const elements = root.querySelectorAll<HTMLElement>('[data-i18n], [data-i18n-html]')
    elements.forEach((el) => {
      const htmlKey = el.dataset.i18nHtml
      const key = el.dataset.i18n || (htmlKey && htmlKey !== 'true' ? htmlKey : '')
      if (!key) return
      const translated = this.lookup.resolve(lang, key)
      if (translated === key) return
      if (el.dataset.i18nHtml !== undefined) {
        if (el.innerHTML !== translated) el.innerHTML = translated
      } else if (el.textContent !== translated) {
        el.textContent = translated
      }
    })

    root.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder
      if (!key) return
      const translated = this.lookup.resolve(lang, key)
      if (translated !== key && el.getAttribute('placeholder') !== translated) {
        el.setAttribute('placeholder', translated)
      }
    })

    root.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((el) => {
      const key = el.dataset.i18nAriaLabel
      if (!key) return
      const translated = this.lookup.resolve(lang, key)
      if (translated !== key && el.getAttribute('aria-label') !== translated) {
        el.setAttribute('aria-label', translated)
      }
    })

    root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
      const key = el.dataset.i18nTitle
      if (!key) return
      const translated = this.lookup.resolve(lang, key)
      if (translated !== key && el.getAttribute('title') !== translated) {
        el.setAttribute('title', translated)
      }
    })
  }

  private translateTextNodes(root: HTMLElement, lang: Language): void {
    const doc = root.ownerDocument ?? document
    const SHOW_TEXT = 4
    const FILTER_REJECT = 2
    const FILTER_ACCEPT = 1
    const walker = doc.createTreeWalker(root, SHOW_TEXT, {
      acceptNode(node: Node) {
        const text = node.textContent?.trim()
        if (!text || text.length < 2) return FILTER_REJECT
        const parent = (node as Text).parentElement
        if (!parent) return FILTER_REJECT
        const closest = parent.closest('script, style, code, pre, kbd, input, textarea')
        if (closest) return FILTER_REJECT
        return FILTER_ACCEPT
      },
    })

    const nodes: Text[] = []
    while (walker.nextNode()) {
      nodes.push(walker.currentNode as Text)
    }

    for (const node of nodes) {
      const parent = node.parentElement
      if (!parent) continue
      const langAncestor = parent.closest('[lang]')
      if (langAncestor && langAncestor.getAttribute('lang') !== lang.htmlLang) continue

      if (lang === ENG) {
        const original = this.originals.get(node)
        if (original !== undefined) {
          if (node.textContent !== original) node.textContent = original
          this.originals.delete(node)
        }
        continue
      }

      const current = node.textContent
      if (!current) continue
      const source = this.originals.get(node) ?? current
      if (!this.originals.has(node)) this.originals.set(node, source)
      const translated = this.textMatcher.translateText(source, lang) ?? source
      if (current !== translated) {
        node.textContent = translated
      }
    }
  }
}
