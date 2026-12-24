import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Window } from 'happy-dom'
import { describe, expect, it } from 'vitest'

const dist = resolve(process.cwd(), 'dist')
const hasDist = existsSync(join(dist, 'index.html'))

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

describe.skipIf(!hasDist)('built output', () => {
  it('contains no .DS_Store or legacy ISO/IEC logo assets', () => {
    const files = walk(dist)
    expect(files.filter(f => f.endsWith('.DS_Store'))).toEqual([])
    expect(files.filter(f => /logo-(iso|iec)\.svg$/.test(f))).toEqual([])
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
