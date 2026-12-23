import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveInformationModelDir } from '../sduSmartPath'

const dirs: string[] = []
const share = (root: string, name: string) => {
  const dir = resolve(root, 'reference-docs', name, 'information_model')
  mkdirSync(dir, { recursive: true })
  return dir
}

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe('resolveInformationModelDir', () => {
  it('finds the information_model directory without a hard-coded share hash', () => {
    const root = mkdtempSync(resolve(tmpdir(), 'isq-sdu-'))
    dirs.push(root)
    const expected = share(root, 'smartsdu-information-model-share-abc123')
    expect(resolveInformationModelDir(root)).toBe(expected)
  })

  it('throws when no share directory exists', () => {
    const root = mkdtempSync(resolve(tmpdir(), 'isq-sdu-'))
    dirs.push(root)
    expect(() => resolveInformationModelDir(root)).toThrow(/No smartsdu-information-model-share/)
  })

  it('throws when the share directory has no information_model directory', () => {
    const root = mkdtempSync(resolve(tmpdir(), 'isq-sdu-'))
    dirs.push(root)
    mkdirSync(resolve(root, 'reference-docs', 'smartsdu-information-model-share-abc123'), { recursive: true })
    expect(() => resolveInformationModelDir(root)).toThrow(/information_model directory not found/)
  })
})
