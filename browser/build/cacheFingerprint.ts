import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

export interface CacheFingerprint {
  version: number
  fingerprint: string
  inputs: { path: string; sha256: string }[]
}

function hashFile(path: string): string {
  if (!existsSync(path)) return 'MISSING'
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

/** Hash a set of source inputs so dev caches are invalidated whenever the data changes. */
export function buildCacheFingerprint(files: readonly string[], version: number): CacheFingerprint {
  const inputs = files
    .map(path => ({ path, sha256: hashFile(path) }))
    .sort((a, b) => a.path.localeCompare(b.path))
  const hash = createHash('sha256')
  hash.update(`version:${version}\n`)
  for (const input of inputs) hash.update(`${input.path}\0${input.sha256}\n`)
  return { version, fingerprint: hash.digest('hex'), inputs }
}

export function isCacheFingerprintCurrent(path: string, expected: CacheFingerprint): boolean {
  try {
    const stored = JSON.parse(readFileSync(path, 'utf-8')) as CacheFingerprint
    return stored.version === expected.version && stored.fingerprint === expected.fingerprint
  } catch {
    return false
  }
}

export function writeCacheFingerprint(path: string, value: CacheFingerprint): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}
