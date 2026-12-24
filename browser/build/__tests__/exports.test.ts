import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { partSummaries } from '../../src/data/generated/meta'

const root = process.cwd()
const manifest = JSON.parse(readFileSync(resolve(root, 'public/exports/manifest.json'), 'utf8'))
const referencePage = readFileSync(resolve(root, 'src/pages/reference.astro'), 'utf8')
const downloadComponent = readFileSync(resolve(root, 'src/components/DatasetDownload.vue'), 'utf8')
const liveEntryCount = Object.values(partSummaries).reduce((sum, part) => sum + part.count, 0)

describe('public RDF exports', () => {
  it('keeps the legacy snapshot marked historical while it differs from the live dataset', () => {
    if (manifest.total_entries === liveEntryCount) return
    expect(manifest.status).toBe('historical')
    expect(manifest.deprecated).toBe(true)
    expect(manifest.note).toMatch(/historical snapshot/i)
  })

  it('uses build-generated complete dataset downloads instead of the legacy snapshot', () => {
    expect(referencePage).toContain('<DatasetDownload />')
    expect(referencePage).not.toContain('/exports/')
    expect(downloadComponent).toContain('/datasets/iso80000-all.jsonld')
    expect(downloadComponent).toContain('/datasets/iso80000-all.ttl')
    expect(downloadComponent).not.toContain('DataLoader')
  })
})
