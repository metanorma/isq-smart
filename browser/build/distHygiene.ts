import { readdirSync, rmSync } from 'node:fs'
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

export function distHygieneIntegration(): AstroIntegration {
  return {
    name: 'isq-dist-hygiene',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const removed = removeDsStoreFiles(fileURLToPath(dir))
        if (removed > 0) console.log(`[isq-smart] Removed ${removed} .DS_Store file(s) from dist`)
      },
    },
  }
}
