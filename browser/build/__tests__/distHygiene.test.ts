import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { removeDsStoreFiles, removeLegacyExportsDir } from '../distHygiene'

const dirs: string[] = []

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe('removeLegacyExportsDir', () => {
  it('removes a historical exports directory from dist but keeps other outputs', () => {
    const root = mkdtempSync(resolve(tmpdir(), 'isq-dist-'))
    dirs.push(root)
    mkdirSync(resolve(root, 'exports'))
    mkdirSync(resolve(root, 'datasets'))
    writeFileSync(resolve(root, 'exports', 'manifest.json'), JSON.stringify({ status: 'historical', deprecated: true }))
    writeFileSync(resolve(root, 'exports', 'old.ttl'), 'invalid')
    writeFileSync(resolve(root, 'datasets', 'iso80000-all.ttl'), 'valid')

    expect(removeLegacyExportsDir(root)).toBe(1)
    expect(() => readFileSync(resolve(root, 'exports', 'old.ttl'))).toThrow()
    expect(readFileSync(resolve(root, 'datasets', 'iso80000-all.ttl'), 'utf8')).toBe('valid')
  })

  it('refuses to remove an exports directory that is not marked historical', () => {
    const root = mkdtempSync(resolve(tmpdir(), 'isq-dist-'))
    dirs.push(root)
    mkdirSync(resolve(root, 'exports'))
    writeFileSync(resolve(root, 'exports', 'manifest.json'), JSON.stringify({ status: 'current' }))
    writeFileSync(resolve(root, 'exports', 'current.ttl'), 'valid')

    expect(removeLegacyExportsDir(root)).toBe(0)
    expect(readFileSync(resolve(root, 'exports', 'current.ttl'), 'utf8')).toBe('valid')
  })
})

describe('removeDsStoreFiles', () => {
  it('removes nested .DS_Store files while leaving other files untouched', () => {
    const root = mkdtempSync(resolve(tmpdir(), 'isq-dist-'))
    dirs.push(root)
    mkdirSync(resolve(root, 'nested'))
    writeFileSync(resolve(root, '.DS_Store'), 'metadata')
    writeFileSync(resolve(root, 'nested', '.DS_Store'), 'metadata')
    writeFileSync(resolve(root, 'index.html'), '<html></html>')

    expect(removeDsStoreFiles(root)).toBe(2)
    expect(resolve(root, 'index.html')).toBeTruthy()
  })
})
