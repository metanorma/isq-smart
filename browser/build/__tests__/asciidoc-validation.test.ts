import { afterEach, describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { validateAsciiDocCache } from '../yaml-data-plugin'
import type { BuildPaths } from '../types'

const dirs: string[] = []
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

function makePaths(): { paths: BuildPaths; datasetDir: string; generatedDir: string } {
  const root = mkdtempSync(resolve(tmpdir(), 'isq-asciidoc-'))
  dirs.push(root)
  const datasetDir = resolve(root, 'dataset')
  const generatedDir = resolve(root, 'generated')
  mkdirSync(datasetDir, { recursive: true })
  mkdirSync(generatedDir, { recursive: true })
  writeFileSync(resolve(datasetDir, 'quantities.yaml'), 'quantities:\n')
  writeFileSync(resolve(datasetDir, 'math.yaml'), 'math:\n')
  return { paths: { datasetDir, generatedDir } as BuildPaths, datasetDir, generatedDir }
}

function hash(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function writeCache(generatedDir: string, datasetDir: string, counts = { failures: 0, parsed: 1, unique: 1 }) {
  const meta = {
    sources: {
      quantities: hash(resolve(datasetDir, 'quantities.yaml')),
      math: hash(resolve(datasetDir, 'math.yaml')),
    },
    counts,
  }
  writeFileSync(resolve(generatedDir, 'asciidoc-cache.ts'), `// meta: ${JSON.stringify(meta)}\nexport const asciidocCache = {}\n`)
}

describe('validateAsciiDocCache', () => {
  it('passes for a complete cache matching current sources', () => {
    const { paths, datasetDir, generatedDir } = makePaths()
    writeCache(generatedDir, datasetDir)
    expect(() => validateAsciiDocCache(paths)).not.toThrow()
  })

  it('fails when the cache is missing', () => {
    const { paths } = makePaths()
    expect(() => validateAsciiDocCache(paths)).toThrow(/Missing generated cache/)
  })

  it('fails when the cache is stale for the dataset', () => {
    const { paths, datasetDir, generatedDir } = makePaths()
    writeCache(generatedDir, datasetDir)
    writeFileSync(resolve(datasetDir, 'quantities.yaml'), 'quantities:\n# changed\n')
    expect(() => validateAsciiDocCache(paths)).toThrow(/stale for the current dataset/)
  })

  it('fails when the cache recorded parse failures', () => {
    const { paths, datasetDir, generatedDir } = makePaths()
    writeCache(generatedDir, datasetDir, { failures: 1, parsed: 0, unique: 1 })
    expect(() => validateAsciiDocCache(paths)).toThrow(/incomplete/)
  })
})
