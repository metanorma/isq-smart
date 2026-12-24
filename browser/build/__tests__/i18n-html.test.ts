import { describe, expect, it } from 'vitest'
import { translateHtml } from '../i18n-html'

describe('translateHtml', () => {
  it('translates static text, data-i18n labels and bound attributes', () => {
    const html = `<!DOCTYPE html><html lang="fr"><head><title data-i18n="page.units.browser_title">Units Database — ISQ Browser</title><meta name="description" content="Browse all measurement units."></head><body><nav aria-label="Primary" data-i18n-aria-label="nav.primary"><a href="/isq-smart/fr/quantities" data-i18n="nav.quantities">Quantities</a></nav><input placeholder="Search units" data-i18n-placeholder="ui.search_units" aria-label="Search entries" data-i18n-aria-label="ui.search_entries"><p data-i18n="notice.independent" data-i18n-html>English notice.</p><span lang="en">mass</span><script>const label = "Quantities"</script></body></html>`
    const out = translateHtml(html)
    expect(out).toContain('Base de données des unités — Navigateur ISQ')
    expect(out).toContain('aria-label="Principal"')
    expect(out).toContain('>Grandeurs</a>')
    expect(out).toContain('placeholder="Rechercher des unités"')
    expect(out).toContain('aria-label="Rechercher des entrées"')
    expect(out).toContain('Contribution communautaire')
    expect(out).toContain('<span lang="en">mass</span>')
    expect(out).toContain('const label = "Quantities"')
    expect(out).toContain('content="Parcourir toutes les unités de mesure."')
  })

  it('translates elements whose data-i18n-html attribute holds the key', () => {
    const html = '<html lang="fr"><body><div data-i18n-html="page.methodology.measurements.intake_3">English intake text</div></body></html>'
    const out = translateHtml(html)
    expect(out).not.toContain('English intake text')
    expect(out).toContain("Le plugin d'ontologie extrait automatiquement chaque nouvel individu")
  })

  it('escapes translated inline text and localizes links inside translated HTML', () => {
    const html = '<html lang="fr"><body><div data-i18n="home.what_is_it_desc" data-i18n-html>English text</div><div data-i18n="page.methodology.cards.concept_system.title">Concept System</div></body></html>'
    const out = translateHtml(html, { base: '/isq-smart/' })
    expect(out).not.toContain('English text')
    expect(out).toContain('Système de concepts')
    expect(out).toContain('grandeurs')
  })
})
