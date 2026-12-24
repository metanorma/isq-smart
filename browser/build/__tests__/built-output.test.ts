import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { Parser } from 'n3'
import { join, resolve } from 'node:path'
import { Window } from 'happy-dom'
import { describe, expect, it } from 'vitest'
import { BASE_PATH, SITE_URL } from '../../src/site.config'

const dist = resolve(process.cwd(), 'dist')
const hasDist = existsSync(join(dist, 'index.html'))

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

describe.skipIf(!hasDist)('built output', () => {
  it('contains no .DS_Store, legacy ISO/IEC logo assets or retired exports directory', () => {
    const files = walk(dist)
    expect(files.filter(f => f.endsWith('.DS_Store'))).toEqual([])
    expect(files.filter(f => /logo-(iso|iec)\.svg$/.test(f))).toEqual([])
    expect(existsSync(join(dist, 'exports'))).toBe(false)
  })

  it('ships valid Turtle and JSON-LD for every generated resource', () => {
    const files = walk(dist)
    const ttlFiles = files.filter(f => f.endsWith('.ttl'))
    expect(ttlFiles.length).toBeGreaterThan(900)
    for (const file of ttlFiles) {
      expect(() => new Parser().parse(readFileSync(file, 'utf-8')), file.slice(dist.length)).not.toThrow()
    }
    for (const file of files.filter(f => f.endsWith('.jsonld'))) {
      expect(() => JSON.parse(readFileSync(file, 'utf-8')), file.slice(dist.length)).not.toThrow()
    }
  })

  it('publishes a complete build-generated dataset export for all entries', () => {
    const context = JSON.parse(readFileSync(join(dist, 'ontologies/isq-context.jsonld'), 'utf-8'))
    expect(context['@context'].smart).toBe('https://w3id.org/standards/smart/ontologies/core/')
    expect(context['@context'].skosxl).toBe('http://www.w3.org/2008/05/skos-xl#')
    expect(context['@context'].isq).toBe('https://w3id.org/standards/isq/ontologies/core/')

    const jsonLd = JSON.parse(readFileSync(join(dist, 'datasets/iso80000-all.jsonld'), 'utf-8'))
    expect(jsonLd['@context']).toBe('https://metanorma.github.io/isq-smart/ontologies/isq-context.jsonld')
    const graph = jsonLd['@graph'] as Record<string, unknown>[]
    const entries = graph.filter(n => Array.isArray(n['@type'])
      && (n['@type'] as string[]).includes('smart:TermEntry')
      && ((n['@type'] as string[]).includes('isq:Quantity') || (n['@type'] as string[]).includes('isq:MathConcept')))
    expect(entries).toHaveLength(961)
    const ids = graph.map(n => n['@id'] as string)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('isq:t4-1')
    expect(ids).toContain('isq:t2-5.1')
    expect(ids).toContain('isq:part-4')
    expect(ids).toContain('isq:unit:kilogram')
    const mass = graph.find(n => n['@id'] === 'isq:t4-1')!
    expect(mass['isq:hasDimension']).toEqual({ '@id': 'isq:dimension:mass' })
    expect(mass['isq:hasKind']).toBeDefined()
    const wave = graph.find(n => n['@id'] === 'isq:t3-19')!
    expect(wave['isq:characterizes']).toEqual([{ '@id': 'isq:entity-wave' }])
    const turtle = readFileSync(join(dist, 'datasets/iso80000-all.ttl'), 'utf-8')
    expect(new Parser().parse(turtle).length).toBeGreaterThan(1000)
  })


  it('sitemap includes xhtml hreflang alternates for localized routes', () => {
    const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf-8')
    expect(sitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
    expect(sitemap).toContain('hreflang="en"')
    expect(sitemap).toContain('hreflang="fr"')
    expect(sitemap).toContain('hreflang="x-default"')
    expect((sitemap.match(/xhtml:link/g) ?? []).length).toBeGreaterThan(100)
  })

  it('serves the entry browser index from a lightweight static endpoint', () => {
    const quantities = JSON.parse(readFileSync(join(dist, 'datasets/entries-quantities.json'), 'utf-8')) as { i: string; tf: string }[]
    const math = JSON.parse(readFileSync(join(dist, 'datasets/entries-math.json'), 'utf-8')) as { i: string }[]
    expect(quantities.length).toBe(723)
    expect(math.length).toBe(238)
    expect(quantities[0]!.tf).toBeTruthy()
    const page = readFileSync(join(dist, 'quantities/index.html'), 'utf-8')
    expect(page).toContain('data-index-url="/isq-smart/datasets/entries-quantities.json"')
    expect(page).not.toContain('data-entry-index')
  })

  it('forwards Open Graph metadata and completes the web manifest', () => {
    const entry = readFileSync(join(dist, 'fr/quantities/part-4/t4-1/index.html'), 'utf-8')
    expect(entry).toMatch(/<meta property="og:title" content="[^"]*[Mm]asse[^"]*"/)
    expect(entry).toMatch(/<meta property="og:image" content="https:\/\/metanorma\.github\.io\/isq-smart\/[^"]+"/)
    expect(entry).toContain('<meta property="og:type" content="website"')
    const manifest = JSON.parse(readFileSync(join(dist, 'site.webmanifest'), 'utf-8'))
    expect(manifest.start_url).toBe(BASE_PATH)
    expect(manifest.scope).toBe(BASE_PATH)
    expect(manifest.description).toBeTruthy()
    expect(manifest.icons[0].src).toBe(`${BASE_PATH}web-app-manifest-192x192.png`)
    const robots = readFileSync(join(dist, 'robots.txt'), 'utf-8')
    expect(robots).toContain(`Sitemap: ${SITE_URL}${BASE_PATH}sitemap-index.xml`)
  })

  it('embeds schema.org JSON-LD on data routes', () => {
    const pages = [
      'units/metre/index.html',
      'dimensions/mass/index.html',
      'kinds/length/index.html',
      'documents/part-4/index.html',
      'ontology/index.html',
      'ontology/isq-Quantity/index.html',
    ]
    for (const page of pages) {
      const path = join(dist, page)
      if (!existsSync(path)) continue
      const html = readFileSync(path, 'utf-8')
      const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      expect(blocks.length, page).toBeGreaterThan(0)
      const types = blocks.map(m => JSON.parse(m[1]!) as Record<string, unknown>).flatMap(node =>
        Array.isArray(node) ? node : [node],
      ).flatMap(node => node['@type'])
      expect(types.length, page).toBeGreaterThan(0)
    }
  })

  it('contains no visible English UI leaks on French pages and marks ontology data as English', () => {
    const leakNeedles = [
      'Skip to content', 'Designations', 'View related quantities', 'Qualified Name',
      'RDF Source', 'Ontology Browser', 'Type Breakdown', 'All Namespaces',
      'Ontology sections', 'View ontology definition', 'Summary by Namespace',
      'Concepts without a scheme', 'No SKOS concepts', 'Object Properties',
      'Datatype Properties', 'Annotation Properties', 'Named Individuals',
      'SHACL Shapes', 'Entity details', 'Inherited Properties', 'Alternative Label',
      'Filter quantities', 'Vocabulary preview', 'Community contribution',
      'Download full ontology as Turtle RDF', 'Entity counts, type distributions',
      'Named individuals of the', 'Visual RDF class hierarchy', 'SKOS concepts and concept schemes',
      'Object, datatype, and annotation', 'Browse mathematical notation defined',
      'Five ways to browse', 'Follow one measurement through', 'The ISQ Browser measurement intake',
      'Academic references for', 'The Pendrill (2024) concept hierarchy: four',
      'Glossary of metrology terms used', 'Ontology: ',
    ]
    const leaks: { page: string; needle: string }[] = []
    for (const file of walk(join(dist, 'fr'))) {
      if (!file.endsWith('.html')) continue
      const raw = readFileSync(file, 'utf-8')
      if (!leakNeedles.some(needle => raw.includes(needle))) continue
      let text = raw.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<script\b[^>]*>[\s\S]*?<\/script[^>]*>/gi, ' ')
      text = text.replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      text = text.replace(/<([a-zA-Z0-9]+)[^>]*\blang="en"[^>]*>[\s\S]*?<\/\1>/g, ' ')
      const title = /<title[^>]*>([\s\S]*?)<\/title>/.exec(raw)?.[1] ?? ''
      const description = /<meta name="description" content="([^"]*)"/.exec(raw)?.[1] ?? ''
      const ariaLabels = [...raw.matchAll(/\b(?:aria-label|title|placeholder)="([^"]*)"/g)].map(m => m[1]).join(' ')
      text = `${text} ${title} ${description} ${ariaLabels}`.replace(/<[^>]+>/g, ' ')
      for (const needle of leakNeedles) {
        if (new RegExp(`(?<![A-Za-z])${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`).test(text)) {
          leaks.push({ page: file.slice(dist.length + 1), needle })
          break
        }
      }
    }
    expect(leaks.slice(0, 10)).toEqual([])
    const frOntology = readFileSync(join(dist, 'fr/ontology/isq-Quantity/index.html'), 'utf-8')
    expect(frOntology).toContain('lang="en"')
    expect(frOntology).toContain('Entité d’ontologie')
    const frUnit = readFileSync(join(dist, 'fr/units/metre/index.html'), 'utf-8')
    expect(frUnit).toContain('placeholder="Filtrer les grandeurs…"')
    expect(frUnit).toContain('aria-label="Filtrer les grandeurs"')
    const frOntologyIndex = readFileSync(join(dist, 'fr/ontology/index.html'), 'utf-8')
    expect(frOntologyIndex).toContain('aria-label="Navigateur d’ontologie"')
    expect(frOntologyIndex).toContain('title="Télécharger l’ontologie complète en RDF Turtle"')
    const frStatistics = readFileSync(join(dist, 'fr/ontology/statistics/index.html'), 'utf-8')
    expect(frStatistics).toContain('Comptages d’entités')
    const frMeasurements = readFileSync(join(dist, 'fr/ontology/measurements/index.html'), 'utf-8')
    expect(frMeasurements).toContain('<title data-i18n="ui.page_meta_ontology_measurements_title">Mesures — Navigateur ISQ</title>')
  }, 20_000)

  it('keeps listing pages static and within island payload and asset budgets', () => {
    const budgets: Record<string, number> = {
      'quantities/part-10/index.html': 450 * 1024,
      'quantities/index.html': 320 * 1024,
      'dimensions/index.html': 300 * 1024,
      'units/index.html': 650 * 1024,
    }
    for (const [page, budget] of Object.entries(budgets)) {
      const path = join(dist, page)
      if (!existsSync(path)) continue
      const buffer = readFileSync(path)
      expect(buffer.byteLength, page).toBeLessThan(budget)
      const html = buffer.toString('utf-8')
      for (const match of html.matchAll(/props="([^"]*)"/g)) {
        expect(match[1]!.length, `${page} island props`).toBeLessThan(8 * 1024)
      }
    }
    const units = readFileSync(join(dist, 'units/index.html'), 'utf-8')
    expect(units).not.toMatch(/component-url="[^"]*UnitBrowser/)
    const files = walk(dist)
    expect(files.filter(f => f.endsWith('.woff2'))).toHaveLength(5)
    const css = files.find(f => f.endsWith('.css'))
    if (css) expect(statSync(css).size).toBeLessThan(250 * 1024)
  })

  it('renders definitions without math fallbacks on sampled pages', () => {
    const pages = [
      'index.html',
      'quantities/index.html',
      'quantities/part-4/t4-1/index.html',
      'units/metre/index.html',
    ]
    for (const page of pages) {
      const html = readFileSync(join(dist, page), 'utf-8')
      expect(html, page).not.toContain('math-fallback')
      expect(html, page).not.toContain('latexmath:[')
    }
  })

  it('includes the community disclaimer and no forbidden joint-standard naming', () => {
    const home = readFileSync(join(dist, 'index.html'), 'utf-8')
    expect(home).toMatch(/community contribution/i)
    expect(home).toMatch(/not affiliated with or endorsed by ISO or IEC/i)

    for (const page of ['index.html', 'quantities/index.html', 'units/metre/index.html', 'about/index.html']) {
      const html = readFileSync(join(dist, page), 'utf-8')
      expect(html, page).not.toMatch(/ISO\/IEC 80000|ISO\/CEI 80000/)
      expect(html, page).not.toMatch(/joint ISO and IEC/i)
    }
  })

  it('keeps sampled page HTML within the post-static-math size budget', () => {
    for (const page of ['index.html', 'quantities/part-10/t10-13.1/index.html']) {
      const path = join(dist, page)
      if (!existsSync(path)) continue
      expect(statSync(path).size, page).toBeLessThan(400 * 1024)
    }
  })

  it('does not leak visible AsciiDoc markers into rendered HTML', () => {
    const pages = [
      'quantities/part-4/t4-1/index.html',
      'quantities/part-12/t12-19/index.html',
      'quantities/part-9/t9-47/index.html',
      'math/part-2-7/t2-7.8/index.html',
      'quantities/part-10/t10-2/index.html',
      'fr/quantities/part-10/t10-2/index.html',
    ]
    for (const page of pages) {
      const path = join(dist, page)
      if (!existsSync(path)) continue
      const window = new Window({ settings: { handleDisabledFileLoadingAsSuccess: true } })
      const doc = new window.DOMParser().parseFromString(readFileSync(path, 'utf-8'), 'text/html')
      for (const el of doc.querySelectorAll('script, style, astro-island')) el.remove()
      expect(doc.body.innerHTML, page).not.toMatch(/stem:\[|latexmath:\[|\[example\]|\[stem(?:%unnumbered)?\]/)
      window.close()
    }
  })

  it('gives entry pages unique descriptive metadata', () => {
    const html = readFileSync(join(dist, 'quantities/part-4/t4-1/index.html'), 'utf-8')
    expect(html).toMatch(/<title[^>]*>[^<]*mass[^<]*ISO 80000-4/i)
    expect(html).toContain('summary_large_image')
  })

  it('ships static French routes with hreflang alternates and localized content', () => {
    const frHome = join(dist, 'fr/index.html')
    if (!existsSync(frHome)) return
    const home = readFileSync(frHome, 'utf-8')
    expect(home).toContain('<html lang="fr"')
    expect(home).toMatch(/<link rel="alternate" hreflang="en" href="https:\/\/metanorma\.github\.io\/isq-smart\/"/)
    expect(home).toMatch(/<link rel="alternate" hreflang="fr" href="https:\/\/metanorma\.github\.io\/isq-smart\/fr\/"/)
    expect(home).toMatch(/<link rel="alternate" hreflang="x-default" href="https:\/\/metanorma\.github\.io\/isq-smart\/"/)
    expect(home).toContain('Système international des grandeurs')
    expect(home).toContain('href="/isq-smart/fr/quantities"')

    const frEntry = readFileSync(join(dist, 'fr/quantities/part-4/t4-1/index.html'), 'utf-8')
    expect(frEntry).toContain('<html lang="fr"')
    expect(frEntry).toContain('<link rel="canonical" href="https://metanorma.github.io/isq-smart/fr/quantities/part-4/t4-1/"')
    expect(frEntry).toContain('>masse<')
    expect(frEntry).toContain('propriété')

    const enEntry = readFileSync(join(dist, 'quantities/part-4/t4-1/index.html'), 'utf-8')
    expect(enEntry).toMatch(/<link rel="alternate" hreflang="fr" href="https:\/\/metanorma\.github\.io\/isq-smart\/fr\/quantities\/part-4\/t4-1\/"/)

    const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf-8')
    expect(sitemap).toContain('https://metanorma.github.io/isq-smart/fr/quantities/part-4/t4-1/')
  })

  it('has a French mirror for every non-error HTML page route', () => {
    if (!existsSync(join(dist, 'fr/index.html'))) return
    const missing: string[] = []
    for (const file of walk(dist)) {
      const rel = file.slice(dist.length + 1).replace(/\\/g, '/')
      if (!rel.endsWith('.html') || rel.startsWith('fr/') || rel.startsWith('deck/') || rel === '404.html') continue
      const frFile = join(dist, 'fr', rel)
      if (!existsSync(frFile)) missing.push(rel)
    }
    expect(missing).toEqual([])
  })

  it('renders editorial French pages with translated prose and a single layout', () => {
    const about = join(dist, 'fr/about/index.html')
    const reference = join(dist, 'fr/reference/index.html')
    if (!existsSync(about) || !existsSync(reference)) return
    const aboutHtml = readFileSync(about, 'utf-8')
    expect(aboutHtml.match(/<header/g)?.length).toBe(1)
    expect(aboutHtml).toContain('À propos d’ISO 80000 &amp; CEI 80000')
    expect(aboutHtml).toContain('De quoi s’agit-il ?')
    expect(aboutHtml).toContain('Espace et temps')
    const refHtml = readFileSync(reference, 'utf-8')
    expect(refHtml).toContain('Modèles d’URL')
    expect(refHtml).toContain('Comment citer, exporter')
    const measurements = readFileSync(join(dist, 'fr/methodology/measurements/index.html'), 'utf-8')
    expect(measurements).toContain('Fournir un fichier Turtle')
  })
})
