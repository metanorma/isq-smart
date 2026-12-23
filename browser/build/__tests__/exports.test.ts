import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { partSummaries } from '../../src/data/generated/meta'

const root = process.cwd()
const manifest = JSON.parse(readFileSync(resolve(root, 'public/exports/manifest.json'), 'utf8'))
const referencePage = readFileSync(resolve(root, 'src/pages/reference.astro'), 'utf8')
const liveEntryCount = Object.values(partSummaries).reduce((sum, part) => sum + part.count, 0)

describe('public RDF export snapshot', () => {
  it('is explicitly marked historical whenever its counts lag the live dataset', () => {
    if (manifest.total_entries === liveEntryCount) return
    expect(manifest.total_entries).toBeLessThan(liveEntryCount)
    expect(manifest.status).toBe('historical')
    expect(manifest.deprecated).toBe(true)
    expect(manifest.note).toMatch(/historical snapshot/i)
  })

  it('is linked from the Reference page', () => {
    expect(referencePage).toContain('/exports/manifest.json')
    expect(referencePage).toContain('/exports/iso80000-all.ttl')
    expect(referencePage).toContain('/exports/iso80000-all.jsonld')
  })
})
