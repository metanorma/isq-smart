import { describe, expect, it } from 'vitest'
import { applyLanguage, initLanguage } from '../client'

describe('runtime language client', () => {
  it('sets the document language without rewriting unmarked text nodes', () => {
    document.body.innerHTML = '<p id="sample">Quantities</p>'
    expect(initLanguage()).toBe('en')
    applyLanguage('fr')
    expect(document.documentElement.lang).toBe('fr')
    expect(document.getElementById('sample')?.textContent).toBe('Quantities')
  })
})
