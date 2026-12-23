import { describe, expect, it } from 'vitest'
import { DomTranslator } from '../DomTranslator'
import { MessageLookup } from '../MessageLookup'
import { buildTextMatcher } from '../TextMatcher'
import { FRA } from '../Language'

const messages = {
  en: { action: { back_to_top: 'Back to top', search: 'Search' } },
  fr: { action: { back_to_top: 'Retour en haut', search: 'Rechercher' } },
}

const translator = new DomTranslator(
  new MessageLookup(messages),
  buildTextMatcher(messages as unknown as Record<string, unknown>),
)

describe('DomTranslator', () => {
  it('translates aria-label and title attributes', () => {
    document.body.innerHTML = `
      <button aria-label="Back to top" data-i18n-aria-label="action.back_to_top"></button>
      <button title="Search" data-i18n-title="action.search"></button>
    `

    translator.translate(document.body, FRA)

    expect(document.querySelector('[data-i18n-aria-label]')?.getAttribute('aria-label')).toBe('Retour en haut')
    expect(document.querySelector('[data-i18n-title]')?.getAttribute('title')).toBe('Rechercher')
  })

  it('leaves untranslated aria-labels untouched', () => {
    document.body.innerHTML = '<button aria-label="Keep" data-i18n-aria-label="missing.key"></button>'

    translator.translate(document.body, FRA)

    expect(document.querySelector('button')?.getAttribute('aria-label')).toBe('Keep')
  })
})
