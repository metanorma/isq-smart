import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const browserRoot = resolve(__dirname, '..', '..')
const testPath = resolve(__dirname, 'compliance.test.ts')

function sourceFiles(dir: string): string[] {
  const files: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (full === testPath || full.startsWith(join(browserRoot, 'src', 'data', 'generated'))) continue
    if (statSync(full).isDirectory()) {
      files.push(...sourceFiles(full))
    } else if (/\.(astro|vue|ts|mdx|yaml)$/.test(name)) {
      files.push(full)
    }
  }
  return files
}

const uiSources = [
  ...sourceFiles(join(browserRoot, 'src')),
  join(browserRoot, 'public', 'deck', 'isq-tc12.html'),
  join(browserRoot, 'index.html'),
  join(browserRoot, 'public', 'ontologies', 'isq.ttl'),
  join(browserRoot, 'public', 'ontologies', 'isq.shacl.ttl'),
  join(browserRoot, 'public', 'ontologies', 'isq-examples.ttl'),
]
const contents = uiSources.map(file => ({
  file: relative(browserRoot, file),
  text: readFileSync(file, 'utf-8'),
}))

describe('ISO/IEC compliance contract', () => {
  it('does not reference ISO or IEC logo images', () => {
    const offenders = contents
      .filter(c => /logo-(?:iso|iec)\.svg/.test(c.text))
      .map(c => c.file)
    expect(offenders).toEqual([])
  })

  it('does not claim the site is an information service of the TCs or copyrighted by ISO/IEC', () => {
    const forbidden = [
      /information service of ISO/i,
      /Content copyright .* ISO and IEC/i,
      /presented to ISO\/TC 12/i,
      /independent project developed by Ribose/i,
    ]
    const offenders = contents
      .filter(c => forbidden.some(re => re.test(c.text)))
      .map(c => c.file)
    expect(offenders).toEqual([])
  })

  it('does not publish ISO or IEC logo assets', () => {
    expect(existsSync(join(browserRoot, 'public', 'img', 'logo-iso.svg'))).toBe(false)
    expect(existsSync(join(browserRoot, 'public', 'img', 'logo-iec.svg'))).toBe(false)

    const distImg = join(browserRoot, 'dist', 'img')
    if (existsSync(distImg)) {
      expect(existsSync(join(distImg, 'logo-iso.svg'))).toBe(false)
      expect(existsSync(join(distImg, 'logo-iec.svg'))).toBe(false)
    }

    // Source artwork stays preserved outside the published public/ directory
    expect(existsSync(join(browserRoot, '..', 'img', 'logo-iso.svg'))).toBe(true)
    expect(existsSync(join(browserRoot, '..', 'img', 'logo-iec.svg'))).toBe(true)
    expect(existsSync(join(browserRoot, 'public', 'img', 'logo-isq.pdf'))).toBe(false)
    expect(existsSync(join(browserRoot, '..', 'img', 'logo-isq.pdf'))).toBe(true)
    expect(existsSync(join(browserRoot, '..', 'img', 'brand-source', 'logo-isq.pdf'))).toBe(true)
  })

  it('uses the ISO 80000 & IEC 80000 series naming, not joint ISO/IEC 80000 naming', () => {
    // This page explains the distinction and necessarily names the incorrect form.
    const allowed = new Set(['src/pages/reference/urn-patterns.astro'])
    const forbidden = [
      /ISO\/IEC 80000/i,
      /ISO\/CEI 80000/i,
      /joint ISO and IEC/i,
      /conjointe de l['’]ISO et de la CEI/i,
    ]
    const offenders = contents
      .filter(c => !allowed.has(c.file) && forbidden.some(re => re.test(c.text)))
      .map(c => c.file)
    expect(offenders).toEqual([])
  })

  it('states the community-contribution disclaimer and no licensing agreement', () => {
    const all = contents.map(c => c.text).join('\n')
    expect(all).toContain('a community contribution designed to assist users of ISO|IEC 80000')
    expect(all).toContain('No licensing agreement with ISO or IEC is in place.')
    expect(all).toContain('not an official ISO or IEC publication')
  })

  it('exposes the disclaimer anchor on the About page and links to it', () => {
    const about = contents.find(c => c.file.endsWith('pages/about/index.mdx'))!.text
    expect(about).toContain('id="disclaimer"')
    const footer = contents.find(c => c.file.endsWith('components/SiteFooter.vue'))!.text
    expect(footer).toContain('#disclaimer')
    const notice = contents.find(c => c.file.endsWith('components/DisclaimerNotice.astro'))!.text
    expect(notice).toContain('#disclaimer')
  })
})
