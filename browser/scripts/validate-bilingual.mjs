#!/usr/bin/env node
// Validate that bilingual dataset fields carry both English and French values.
// Reads the same ISO_80000_DIR checkout as the build scripts.

import { existsSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load as yamlLoad } from 'js-yaml'

const __dirname = dirname(fileURLToPath(import.meta.url))
const browserRoot = resolve(__dirname, '..')
const repoRoot = resolve(browserRoot, '..')
const isoDir = resolve(repoRoot, process.env.ISO_80000_DIR || 'iso-iec-80000')
const datasetDir = resolve(isoDir, 'sources/dataset')
const strict = process.argv.includes('--strict')

const files = ['math.yaml', 'quantities.yaml']
const issues = []
let total = 0

for (const file of files) {
  const path = resolve(datasetDir, file)
  if (!existsSync(path)) {
    console.error(`[bilingual] Missing required dataset file: ${path}`)
    process.exit(1)
  }
  const entries = yamlLoad(readFileSync(path, 'utf-8'))
  if (!Array.isArray(entries)) {
    console.error(`[bilingual] ${file} did not contain a list`)
    process.exit(1)
  }
  for (const entry of entries) {
    total++
    const id = entry.id || entry.num || '(unknown)'
    const designations = entry.designations ?? []
    designations.forEach((item, index) => {
      const designation = item.designation ?? {}
      const hasEn = Boolean(designation.en?.text)
      const hasFr = Boolean(designation.fr?.text)
      if (hasEn !== hasFr) {
        issues.push(`${file} ${id}: designation[${index}] ${hasEn ? 'en-only' : 'fr-only'}`)
      }
    })
    for (const field of ['def', 'remarks']) {
      const value = entry[field] ?? {}
      const hasEn = Boolean(value.en)
      const hasFr = Boolean(value.fr)
      if (hasEn !== hasFr) {
        issues.push(`${file} ${id}: ${field} ${hasEn ? 'en-only' : 'fr-only'}`)
      }
    }
  }
}

console.log(`[bilingual] Checked ${total} entries; ${issues.length} asymmetry issue(s)`)
for (const issue of issues.slice(0, 20)) console.log(`  ${issue}`)
if (issues.length > 20) console.log(`  ... and ${issues.length - 20} more`)
if (strict && issues.length > 0) process.exit(1)
