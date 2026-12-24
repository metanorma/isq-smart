import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import {
  buildCacheFingerprint,
  isCacheFingerprintCurrent,
  writeCacheFingerprint,
} from '../cacheFingerprint'

const dirs: string[] = []
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe('build cache fingerprint', () => {
  it('changes when a source input changes', () => {
    const dir = mkdtempSync(resolve(tmpdir(), 'isq-cache-'))
    dirs.push(dir)
    const file = resolve(dir, 'data.yaml')
    writeFileSync(file, 'a: 1\n')
    const first = buildCacheFingerprint([file], 1)
    writeFileSync(file, 'a: 2\n')
    const second = buildCacheFingerprint([file], 1)
    expect(second.fingerprint).not.toBe(first.fingerprint)
  })

  it('detects stored fingerprints only when version and inputs match', () => {
    const dir = mkdtempSync(resolve(tmpdir(), 'isq-cache-'))
    dirs.push(dir)
    const file = resolve(dir, 'data.yaml')
    const cache = resolve(dir, '.cache.json')
    writeFileSync(file, 'a: 1\n')
    const expected = buildCacheFingerprint([file], 1)
    expect(isCacheFingerprintCurrent(cache, expected)).toBe(false)
    writeCacheFingerprint(cache, expected)
    expect(isCacheFingerprintCurrent(cache, expected)).toBe(true)
    expect(isCacheFingerprintCurrent(cache, buildCacheFingerprint([file], 2))).toBe(false)
  })
})
