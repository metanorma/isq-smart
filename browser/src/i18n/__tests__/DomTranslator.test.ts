import { describe, expect, it } from 'vitest'
import { DomTranslator } from '../DomTranslator'
import { MessageLookup } from '../MessageLookup'
import { buildTextMatcher } from '../TextMatcher'
import { ENG, FRA } from '../Language'

const messages = {
  en: {
    action: { back_to_top: 'Back to top', search: 'Search' },
    ui: { all_entries: 'All entries' },
  },
  fr: {
    action: { back_to_top: 'Retour en haut', search: 'Rechercher' },
    ui: { all_entries: 'Toutes les entrées' },
  },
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

  it('translates plain text nodes and restores them when switching back to English', () => {
    document.body.innerHTML = '<p>All entries</p>'
    const paragraph = document.querySelector('p')!

    translator.translate(document.body, FRA)
    expect(paragraph.textContent).toBe('Toutes les entrées')

    translator.translate(document.body, ENG)
    expect(paragraph.textContent).toBe('All entries')
  })

  it('translates data-i18n-html elements that carry the key in the attribute value', () => {
    document.body.innerHTML = '<div data-i18n-html="ui.all_entries">All entries</div>'

    translator.translate(document.body, FRA)

    expect(document.querySelector('[data-i18n-html]')?.textContent).toBe('Toutes les entrées')
  })

  it('does not translate text inside an explicit lang block', () => {
    document.body.innerHTML = '<div lang="en"><p>All entries</p></div>'

    translator.translate(document.body, FRA)

    expect(document.querySelector('p')?.textContent).toBe('All entries')
  })
})
