#!/usr/bin/env node
// Make fresh-clone `npm test` / `npm run check` self-seeding: generated data is
// derived output, so build it on demand when it has not been created yet.

import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const browserRoot = resolve(__dirname, '..')
const generatedDir = resolve(browserRoot, 'src/data/generated')
const required = [
  'ontology.ts',
  'unitsdb.ts',
  'physical-dimensions.ts',
  'domain-index.ts',
  'meta.ts',
  'kinds.ts',
  'entities.ts',
  'hierarchy.ts',
  'part-4.ts',
  'part-2-7.ts',
]
const missing = required.filter(file => !existsSync(resolve(generatedDir, file)))
if (missing.length === 0) process.exit(0)

const repoRoot = resolve(browserRoot, '..')
const isoDir = resolve(repoRoot, process.env.ISO_80000_DIR || 'iso-iec-80000')
const unitsdbDir = resolve(repoRoot, process.env.UNITSDB_DIR || 'unitsdb')
const sduDir = resolve(repoRoot, process.env.SDU_SMART_DIR || 'sdu-smart')
const missingRepos = []
if (!existsSync(isoDir)) missingRepos.push('metanorma/iso-iec-80000')
if (!existsSync(unitsdbDir)) missingRepos.push('unitsml/unitsdb')
if (!existsSync(sduDir)) missingRepos.push('metanorma/sdu-smart')
if (missingRepos.length) {
  console.error('[ensure-generated] Missing generated data and data repos:')
  for (const repo of missingRepos) console.error(`  git clone https://github.com/${repo}.git`)
  console.error('  Or set ISO_80000_DIR, UNITSDB_DIR, SDU_SMART_DIR.')
  process.exit(1)
}

console.log(`[ensure-generated] Missing ${missing.join(', ')}; running build to seed generated data...`)
const result = spawnSync('npm', ['run', 'build'], { cwd: browserRoot, stdio: 'inherit' })
process.exit(result.status ?? 1)
