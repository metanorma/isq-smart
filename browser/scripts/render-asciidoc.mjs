#!/usr/bin/env node
// Parse AsciiDoc def/remarks fields with Ceradoc into a content-hash-keyed
// CoreModel cache consumed synchronously by src/data/asciidoc.ts.
// Runs outside Vite's module system (predev/prebuild).

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load as yamlLoad } from 'js-yaml'
import { initCeradoc } from 'ceradoc'
import { contentHash, prepareField, prune } from './asciidoc-preprocess.mjs'
import { selectLatestEditions } from './entries-model.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const browserRoot = resolve(__dirname, '..')
const repoRoot = resolve(browserRoot, '..')
const isoIec80000Dir = resolve(repoRoot, process.env.ISO_80000_DIR || 'iso-iec-80000')
const datasetDir = resolve(isoIec80000Dir, 'sources/dataset')
const generatedDir = resolve(browserRoot, 'src/data/generated')
const cachePath = resolve(generatedDir, 'asciidoc-cache.ts')
const ceradocPackagePath = resolve(browserRoot, 'node_modules/ceradoc/package.json')

const ASCIIDOC_CACHE_SCHEMA_VERSION = 1
const ASCIIDOC_RENDERER_VERSION = 2
const BATCH_SIZE = 100

const quantitiesPath = resolve(datasetDir, 'quantities.yaml')
const mathPath = resolve(datasetDir, 'math.yaml')

function isMissingFile(error) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'
}

function hashFile(path) {
  if (!existsSync(path)) throw new Error(`Missing required dataset file: ${path}`)
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function parseBatch(engine, prepared) {
  let source = '= Batch\n\n'
  for (let i = 0; i < prepared.length; i++) {
    source += `== ISQ_FIELD_${i}\n\n${prepared[i]}\n\n`
  }
  const core = engine.parseToCore(source)
  const sections = (core.children ?? []).filter(child => child.type === 'SectionElement')
  if (sections.length !== prepared.length) return null
  const byTitle = new Map(sections.map(section => [section.title, section]))
  const docs = []
  for (let i = 0; i < prepared.length; i++) {
    const section = byTitle.get(`ISQ_FIELD_${i}`)
    if (!section) return null
    docs.push({ type: 'DocumentElement', title: '', children: section.children ?? [] })
  }
  return docs
}

function parseSingle(engine, prepared) {
  const core = engine.parseToCore(`${prepared}\n`)
  return { type: 'DocumentElement', title: '', children: core.children ?? [] }
}

function readCeradocVersion() {
  return JSON.parse(readFileSync(ceradocPackagePath, 'utf-8')).version
}

function collectFields() {
  const fields = []
  for (const path of [quantitiesPath, mathPath]) {
    let data
    try {
      data = yamlLoad(readFileSync(path, 'utf-8'))
    } catch (error) {
      if (isMissingFile(error)) continue
      throw error
    }
    if (!Array.isArray(data)) continue
    for (const entry of selectLatestEditions(data)) {
      for (const lang of ['en', 'fr']) {
        if (typeof entry.def?.[lang] === 'string') fields.push(entry.def[lang])
        if (typeof entry.remarks?.[lang] === 'string') fields.push(entry.remarks[lang])
      }
    }
  }
  return fields
}

function readExistingMeta() {
  let content
  try {
    content = readFileSync(cachePath, 'utf-8')
  } catch (error) {
    if (isMissingFile(error)) return null
    throw error
  }
  const firstLine = content.split('\n', 1)[0]
  if (!firstLine.startsWith('// meta: ')) return null
  try {
    return JSON.parse(firstLine.slice('// meta: '.length))
  } catch {
    return null
  }
}

function isCacheCurrent(meta, expected) {
  if (!meta) return false
  return meta.schemaVersion === expected.schemaVersion
    && meta.rendererVersion === expected.rendererVersion
    && meta.ceradocVersion === expected.ceradocVersion
    && meta.sources?.quantities === expected.sources.quantities
    && meta.sources?.math === expected.sources.math
    && meta.counts?.failures === 0
}

console.log('[asciidoc] Preparing Ceradoc CoreModel cache...')

for (const file of [quantitiesPath, mathPath]) {
  if (!existsSync(file)) {
    console.error(`[asciidoc] Missing required dataset file: ${file}`)
    process.exit(1)
  }
}

const ceradocVersion = readCeradocVersion()
const sources = {
  quantities: hashFile(quantitiesPath),
  math: hashFile(mathPath),
}
const expected = {
  schemaVersion: ASCIIDOC_CACHE_SCHEMA_VERSION,
  rendererVersion: ASCIIDOC_RENDERER_VERSION,
  ceradocVersion,
  sources,
}

const existingMeta = readExistingMeta()
if (isCacheCurrent(existingMeta, expected)) {
  console.log('[asciidoc] Cache is up to date, skipping parse')
  process.exit(0)
}

let fields
try {
  fields = collectFields()
} catch (error) {
  console.error('[asciidoc] Failed to read dataset:', error?.message ?? String(error))
  process.exit(1)
}
if (fields.length === 0) {
  console.error(`[asciidoc] No dataset fields found in ${datasetDir}`)
  process.exit(1)
}

const uniqueFields = [...new Set(fields)].sort()
const hashToField = new Map()
for (const text of uniqueFields) {
  const hash = contentHash(text)
  const previous = hashToField.get(hash)
  if (previous !== undefined && previous !== text) {
    console.error(`[asciidoc] Hash collision for field starting: ${JSON.stringify(text.slice(0, 80))}`)
    process.exit(1)
  }
  hashToField.set(hash, text)
}

console.log(`[asciidoc] Collected ${fields.length} field values (${uniqueFields.length} unique)`)

const t0 = Date.now()
const engine = await initCeradoc()
const rawDocuments = new Map()
const failures = []
let parsedFields = 0

for (let start = 0; start < uniqueFields.length; start += BATCH_SIZE) {
  const chunk = uniqueFields.slice(start, start + BATCH_SIZE)
  const prepared = chunk.map(prepareField)
  let docs = null
  try {
    docs = parseBatch(engine, prepared)
  } catch (error) {
    console.warn(`[asciidoc] Batch parse failed at ${start}: ${error?.message ?? String(error)}`)
  }
  if (!docs) {
    docs = []
    for (let i = 0; i < chunk.length; i++) {
      try {
        docs.push(parseSingle(engine, prepared[i]))
      } catch (error) {
        docs.push(null)
        failures.push({ index: start + i, message: error?.message ?? String(error) })
      }
    }
  }
  for (let i = 0; i < chunk.length; i++) {
    const doc = docs[i]
    if (!doc) continue
    rawDocuments.set(contentHash(chunk[i]), prune(doc))
    parsedFields++
  }
  if (parsedFields > 0 && parsedFields % 1000 < BATCH_SIZE) {
    console.log(`[asciidoc] Progress: ${parsedFields}/${uniqueFields.length}`)
  }
}

const documents = {}
for (const hash of [...rawDocuments.keys()].sort()) {
  documents[hash] = rawDocuments.get(hash)
}

const meta = {
  ...expected,
  counts: {
    fields: fields.length,
    unique: uniqueFields.length,
    parsed: parsedFields,
    failures: failures.length,
  },
}

if (failures.length > 0) {
  console.error(`[asciidoc] ${failures.length} field(s) failed to parse; refusing to write stale cache:`)
  for (const failure of failures.slice(0, 50)) {
    console.error(`  #${failure.index}: ${failure.message}`)
  }
  process.exit(1)
}

mkdirSync(generatedDir, { recursive: true })
const json = JSON.stringify(documents)
const module = `// meta: ${JSON.stringify(meta)}\n`
  + '// Generated by scripts/render-asciidoc.mjs — do not edit.\n'
  + `export const asciidocCache: Record<string, unknown> = JSON.parse(${JSON.stringify(json)}) as Record<string, unknown>\n`
writeFileSync(cachePath, module)
console.log(`[asciidoc] Parsed ${parsedFields} fields in ${((Date.now() - t0) / 1000).toFixed(1)}s`)
console.log(`[asciidoc] Cache written to ${cachePath} (${(module.length / 1024 / 1024).toFixed(2)} MB)`)
