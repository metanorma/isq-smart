import { describe, expect, it } from 'vitest'
import { messages } from '../messages'
import { buildTextMatcher } from '../TextMatcher'
import { FRA } from '../Language'

const matcher = buildTextMatcher(messages as unknown as Record<string, unknown>)

const UI_STRINGS = [
  'All entries',
  'Group by part',
  'No units match your search',
  'Class Hierarchy',
  'Instance IRI',
  'Related Entities',
  'Entity Distribution',
  'Recently Viewed',
  'No dimensions match your search',
  'Complete entry dataset as JSON-LD with UnitsML vocabulary context',
  'Ontology Browser',
  'Browse Ontology',
  'Filter ontology…',
  'Filter entities…',
  'Expand all',
  'Collapse all',
]

describe('Vue UI translation coverage', () => {
  for (const text of UI_STRINGS) {
    it(`translates "${text}"`, () => {
      expect(matcher.translateText(text, FRA)).toBeTruthy()
    })
  }

  it('every ui key has a non-empty French value', () => {
    const en = (messages as unknown as { en: { ui: Record<string, string> } }).en.ui
    const fr = (messages as unknown as { fr: { ui: Record<string, string> } }).fr.ui
    for (const key of Object.keys(en)) {
      expect(fr[key], key).toBeTruthy()
    }
  })
})
