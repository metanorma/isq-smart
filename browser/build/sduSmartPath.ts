import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const SHARE_PREFIX = 'smartsdu-information-model-share-'

/**
 * Resolve the SmartSDU information-model directory without hard-coding the
 * share hash in its directory name.
 */
export function resolveInformationModelDir(sduSmartDir: string): string {
  const referenceDocsDir = resolve(sduSmartDir, 'reference-docs')
  const shares = existsSync(referenceDocsDir)
    ? readdirSync(referenceDocsDir, { withFileTypes: true })
      .filter(d => d.isDirectory() && d.name.startsWith(SHARE_PREFIX))
      .map(d => d.name)
      .sort()
    : []

  if (shares.length === 0) {
    throw new Error(`[isq-smart] No ${SHARE_PREFIX}* directory found under ${referenceDocsDir}`)
  }
  if (shares.length > 1) {
    console.warn(`[isq-smart] Multiple SmartSDU share directories found; using ${shares[shares.length - 1]}`)
  }

  const informationModelDir = resolve(referenceDocsDir, shares[shares.length - 1]!, 'information_model')
  if (!existsSync(informationModelDir)) {
    throw new Error(`[isq-smart] SmartSDU information_model directory not found at ${informationModelDir}`)
  }
  return informationModelDir
}
