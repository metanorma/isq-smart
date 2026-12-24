import type { Plugin } from 'vite'
import { writeFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { MathCollector } from './math-collector'
import type { BuildPaths } from './types'
import { createBuildContext } from './buildContext'
import { loadEntries, filterEntries } from './stages/load-entries'
import { buildParts } from './stages/build-parts'
import { buildXrefs } from './stages/build-xrefs'
import { buildUnits } from './stages/build-units'
import { buildDimensions } from './stages/build-dimensions'
import { buildDocuments } from './stages/build-documents'
import { buildDomainIndex } from './stages/build-domain-index'
import { buildKinds } from './stages/build-kinds'
import { buildHierarchy } from './stages/build-hierarchy'
import { buildEntities } from './stages/build-entities'
import { buildConceptLinks } from './stages/build-concept-links'
import { UnitsDbModel } from './model/UnitsDbModel'
import { buildCacheFingerprint, isCacheFingerprintCurrent, writeCacheFingerprint } from './cacheFingerprint'


const YAML_DATA_CACHE_VERSION = 2

function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

export function validateAsciiDocCache(paths: BuildPaths): void {
  const cachePath = resolve(paths.generatedDir, 'asciidoc-cache.ts')
  if (!existsSync(cachePath)) {
    throw new Error(`[asciidoc] Missing generated cache at ${cachePath}. Run node scripts/render-asciidoc.mjs.`)
  }
  const firstLine = readFileSync(cachePath, 'utf-8').split('\n', 1)[0]
  if (!firstLine.startsWith('// meta: ')) {
    throw new Error(`[asciidoc] Cache at ${cachePath} has no metadata header. Run node scripts/render-asciidoc.mjs.`)
  }
  let meta: { sources?: { quantities?: string; math?: string }; counts?: { failures?: number; parsed?: number; unique?: number } }
  try {
    meta = JSON.parse(firstLine.slice('// meta: '.length))
  } catch {
    throw new Error(`[asciidoc] Cache at ${cachePath} has invalid metadata. Run node scripts/render-asciidoc.mjs.`)
  }
  const quantitiesPath = resolve(paths.datasetDir, 'quantities.yaml')
  const mathPath = resolve(paths.datasetDir, 'math.yaml')
  if (!existsSync(quantitiesPath) || !existsSync(mathPath)) {
    throw new Error(`[asciidoc] Missing dataset YAML in ${paths.datasetDir}`)
  }
  if (meta.sources?.quantities !== sha256File(quantitiesPath) || meta.sources?.math !== sha256File(mathPath)) {
    throw new Error(`[asciidoc] Cache at ${cachePath} is stale for the current dataset. Run node scripts/render-asciidoc.mjs.`)
  }
  if (meta.counts?.failures !== 0 || meta.counts?.parsed !== meta.counts?.unique) {
    throw new Error(`[asciidoc] Cache at ${cachePath} is incomplete (${JSON.stringify(meta.counts)}). Run node scripts/render-asciidoc.mjs.`)
  }
}

function yamlDataInputFiles(paths: BuildPaths): string[] {
  return [
    resolve(paths.datasetDir, 'quantities.yaml'),
    resolve(paths.datasetDir, 'math.yaml'),
    resolve(paths.unitsdbDir, 'units.yaml'),
    resolve(paths.unitsdbDir, 'quantities.yaml'),
    resolve(paths.unitsdbDir, 'dimensions.yaml'),
    resolve(paths.unitsdbDir, 'prefixes.yaml'),
  ]
}

export function yamlDataPlugin(paths: BuildPaths): Plugin {
  const { sourcesDir, generatedDir, unitsdbDir } = paths
  let buildGeneration: Promise<void> | null = null

  async function generateFiles() {
    validateAsciiDocCache(paths)
    const raw = loadEntries(paths.datasetDir)
    const model = UnitsDbModel.load(unitsdbDir)
    const ctx = createBuildContext(paths)
    const allEntries = filterEntries(raw, ctx)
    const visibleQuantities = raw.quantities.filter(e => !ctx.isExcluded(e.part.toString()))
    const visibleMath = raw.math.filter(e => !ctx.isExcluded(e.part.toString()))
    const visibleRaw = { quantities: visibleQuantities, math: visibleMath }

    MathCollector.generatedDir = generatedDir
    const allExprs = MathCollector.collect(allEntries)
    const { mathml: globalMathCache, mathmlBlock: globalMathBlockCache, latex: globalLatexCache } = await MathCollector.render(allExprs)

    if (!existsSync(generatedDir)) mkdirSync(generatedDir, { recursive: true })

    const { summaries } = buildParts(visibleRaw, globalMathCache, globalMathBlockCache, globalLatexCache, generatedDir, ctx)

    const kindResult = buildKinds(visibleQuantities, ctx, generatedDir, model)
    buildHierarchy(visibleQuantities, kindResult, ctx, generatedDir)
    buildEntities(visibleQuantities, ctx, generatedDir)

    buildDocuments(allEntries, sourcesDir, generatedDir, ctx)

    const isoUnits = buildUnits(visibleQuantities, model, ctx, generatedDir)

    const dimsResult = buildDimensions(isoUnits, model, ctx, generatedDir)

    buildConceptLinks(kindResult.kinds, dimsResult.physicalDimensions, generatedDir)

    writeFileSync(
      resolve(generatedDir, 'meta.ts'),
      `import type { PartSummary } from '../types'\n`
      + `export const partSummaries = ${JSON.stringify(summaries)} as Record<string, PartSummary>\n`,
    )

    writeFileSync(
      resolve(generatedDir, 'routes.ts'),
      `export const allRoutes: string[] = ${JSON.stringify([...ctx.routes].sort())}\n`,
    )

    buildXrefs(allEntries, generatedDir)
    buildDomainIndex(allEntries, globalMathCache, generatedDir)
    writeCacheFingerprint(
      resolve(generatedDir, '.yaml-data-cache.json'),
      buildCacheFingerprint(yamlDataInputFiles(paths), YAML_DATA_CACHE_VERSION),
    )
  }

  return {
    name: 'yaml-data',
    async configResolved(config) {
      const isBuild = config.command === 'build'
      const metaExists = existsSync(resolve(generatedDir, 'meta.ts'))
      const cachePath = resolve(generatedDir, '.yaml-data-cache.json')
      const fingerprint = buildCacheFingerprint(yamlDataInputFiles(paths), YAML_DATA_CACHE_VERSION)
      const cacheCurrent = metaExists && isCacheFingerprintCurrent(cachePath, fingerprint)

      if (!isBuild && cacheCurrent) {
        console.log('[yaml-data] Using cached generated data')
        return
      }

      if (!buildGeneration) {
        console.log('[yaml-data] Generating data files...')
        buildGeneration = generateFiles().then(() => console.log('[yaml-data] Done'))
      }
      await buildGeneration
    },
  }
}
