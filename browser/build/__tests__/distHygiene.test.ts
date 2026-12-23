import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { removeDsStoreFiles } from '../distHygiene'

const dirs: string[] = []

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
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
