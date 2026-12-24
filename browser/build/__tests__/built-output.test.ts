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
})
