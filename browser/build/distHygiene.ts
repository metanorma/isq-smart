import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AstroIntegration } from 'astro'

/** Remove Finder metadata copied from public/ so it never reaches the deploy. */
export function removeDsStoreFiles(dir: string): number {
  let removed = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      removed += removeDsStoreFiles(path)
    } else if (entry.name === '.DS_Store') {
      rmSync(path, { force: true })
      removed++
    }
  }
  return removed
}


/**
 * The legacy public/exports snapshot is historical, contains invalid Turtle and
 * is no longer linked from Reference. Keep the source archive in the repo but
 * never publish it; current exports are generated at /datasets.
 */
export function removeLegacyExportsDir(dir: string): number {
  const exportsDir = join(dir, 'exports')
  const manifestPath = join(exportsDir, 'manifest.json')
  if (!existsSync(exportsDir) || !existsSync(manifestPath)) return 0
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as {
      status?: string
      deprecated?: boolean
    }
    if (manifest.status !== 'historical' || manifest.deprecated !== true) return 0
  } catch {
    return 0
  }
  rmSync(exportsDir, { recursive: true, force: true })
  return 1
}

export function distHygieneIntegration(): AstroIntegration {
  return {
    name: 'isq-dist-hygiene',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const distDir = fileURLToPath(dir)
        const removed = removeDsStoreFiles(distDir)
        if (removed > 0) console.log(`[isq-smart] Removed ${removed} .DS_Store file(s) from dist`)
        if (removeLegacyExportsDir(distDir)) console.log('[isq-smart] Retired legacy public/exports archive from dist')
      },
    },
  }
}
