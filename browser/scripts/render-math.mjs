#!/usr/bin/env node
// Pre-render math expressions with Plurimath into a versioned cache that the
// Vite build plugin reads. Runs outside Vite's module system.

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load as yamlLoad } from 'js-yaml'
import { selectLatestEditions } from './entries-model.mjs'
import {
  isMathCacheCurrent,
  renderAsciiMath,
  renderLatexMath,
  MATH_CACHE_SCHEMA_VERSION,
  MATH_RENDERER_VERSION,
} from './math-renderer.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const browserRoot = resolve(__dirname, '..')
const repoRoot = resolve(browserRoot, '..')
const isoIec80000Dir = resolve(repoRoot, process.env.ISO_80000_DIR || 'iso-iec-80000')
const datasetDir = resolve(isoIec80000Dir, 'sources/dataset')
const generatedDir = resolve(browserRoot, 'src/data/generated')
const plurimathPackagePath = resolve(browserRoot, 'node_modules/@plurimath/plurimath/package.json')

const quantitiesPath = resolve(datasetDir, 'quantities.yaml')
const mathPath = resolve(datasetDir, 'math.yaml')
const cachePath = resolve(generatedDir, 'math-cache.json')

const ASCIIMATH_BLOCK = /\[stem(?:%unnumbered)?\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const LATEX_BLOCK = /\[latexmath(?:%unnumbered)?\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const STEM_WRAP = /^stem:\[([^\]]+)\]$/
const LATEX_WRAP = /^latexmath:\[([^\]]+)\]$/

function decodeEntities(s) {
  return s.replace(/&#x([0-9A-Fa-f]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
}

function isMissingFile(error) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'
}

function hashFile(path) {
  if (!existsSync(path)) throw new Error(`Missing required dataset file: ${path}`)
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function collectMatches(text, regex, target) {
  if (typeof text !== 'string') return
  let m
  while ((m = regex.exec(text)) !== null) target.add(m[1].trim())
}

function collectInline(text, prefix, target) {
  if (typeof text !== 'string') return
  let from = 0
  while (true) {
    const start = text.indexOf(`${prefix}[`, from)
    if (start === -1) break
    const open = start + prefix.length + 1
    let end = -1
    for (let i = open; i < text.length; i++) {
      if (text[i] === '\\' && text[i + 1] === ']') {
        i++
        continue
      }
      if (text[i] === ']') {
        end = i
        break
      }
    }
    if (end === -1) break
    const expr = text.slice(open, end).replaceAll('\\]', ']').trim()
    if (expr) target.add(expr)
    from = end + 1
  }
}

function collectFromText(text, asciimath, latex) {
  collectInline(text, 'stem:', asciimath)
  collectInline(text, 'latexmath:', latex)
  collectMatches(text, ASCIIMATH_BLOCK, asciimath)
  collectMatches(text, LATEX_BLOCK, latex)
}

function collectFromEntry(entry, asciimath, latex) {
  entry.symbols?.forEach(s => {
    if (LATEX_WRAP.test(s)) latex.add(s.replace(LATEX_WRAP, '$1'))
    else asciimath.add(s.replace(STEM_WRAP, '$1'))
  })
  entry.units?.forEach(u => u.symbol?.forEach(s => {
    if (LATEX_WRAP.test(s)) latex.add(s.replace(LATEX_WRAP, '$1'))
    else asciimath.add(s.replace(STEM_WRAP, '$1'))
  }))
  if (entry.def) {
    collectFromText(entry.def.en, asciimath, latex)
    collectFromText(entry.def.fr, asciimath, latex)
  }
  if (entry.remarks) {
    collectFromText(entry.remarks.en, asciimath, latex)
    collectFromText(entry.remarks.fr, asciimath, latex)
  }
}

function readPlurimathVersion() {
  return JSON.parse(readFileSync(plurimathPackagePath, 'utf-8')).version
}

console.log('[math] Pre-rendering math expressions...')

for (const file of [quantitiesPath, mathPath]) {
  if (!existsSync(file)) {
    console.error(`[math] Missing required dataset file: ${file}`)
    process.exit(1)
  }
}

const plurimathVersion = readPlurimathVersion()
const sources = {
  quantities: hashFile(quantitiesPath),
  math: hashFile(mathPath),
}

let existing = null
try {
  existing = JSON.parse(readFileSync(cachePath, 'utf-8'))
} catch (error) {
  if (!isMissingFile(error)) throw error
}
if (existing && isMathCacheCurrent(existing, { plurimathVersion, sources })) {
  console.log('[math] Cache is up to date, skipping render')
  process.exit(0)
}

const asciimathExprs = new Set()
const latexExprs = new Set()

for (const path of [quantitiesPath, mathPath]) {
  let data
  data = yamlLoad(readFileSync(path, 'utf-8'))
  for (const entry of selectLatestEditions(data)) collectFromEntry(entry, asciimathExprs, latexExprs)
}

console.log(`[math] Collected ${asciimathExprs.size} AsciiMath and ${latexExprs.size} LaTeX expressions`)

const mathml = {}
const mathmlBlock = {}
const latex = {}
const diagnostics = []
const failures = []

function record(format, expr, rendered) {
  mathml[expr] = rendered.inline
  mathmlBlock[expr] = rendered.block
  latex[expr] = rendered.latex
}

const seenDiagnostics = new Set()

function diagnosticSink(format, expr) {
  return diagnostic => {
    const message = diagnostic.message ?? String(diagnostic)
    const key = `${format}\u0000${expr}\u0000${message}`
    if (seenDiagnostics.has(key)) return
    seenDiagnostics.add(key)
    diagnostics.push({ format, expr, ...diagnostic, message })
  }
}

let done = 0
for (const expr of asciimathExprs) {
  done++
  if (done % 500 === 0) console.log(`[math] Progress: ${done}/${asciimathExprs.size + latexExprs.size}`)
  try {
    record('asciimath', expr, renderAsciiMath(decodeEntities(expr), diagnosticSink('asciimath', expr), diagnosticSink('asciimath', expr)))
  } catch (error) {
    failures.push({ format: 'asciimath', expr, message: error?.message ?? String(error) })
  }
}

const latexMathml = {}
const latexMathmlBlock = {}
const latexLatex = {}
for (const expr of latexExprs) {
  done++
  try {
    const rendered = renderLatexMath(decodeEntities(expr), diagnosticSink('latexmath', expr), diagnosticSink('latexmath', expr))
    latexMathml[expr] = rendered.inline
    latexMathmlBlock[expr] = rendered.block
    latexLatex[expr] = rendered.latex
  } catch (error) {
    failures.push({ format: 'latexmath', expr, message: error?.message ?? String(error) })
  }
}

for (const expr of latexExprs) {
  if (mathml[expr] && mathml[expr] !== latexMathml[expr]) {
    failures.push({
      format: 'latexmath',
      expr,
      message: 'expression collides with an AsciiMath key but renders differently',
    })
  }
}

if (diagnostics.length > 0) {
  console.warn(`[math] ${diagnostics.length} unsupported construct diagnostic(s):`)
  for (const d of diagnostics.slice(0, 20)) {
    console.warn(`  [${d.format}] ${d.expr}: ${d.message}`)
  }
}

if (failures.length > 0) {
  console.error(`[math] Failed to render ${failures.length} expression(s):`)
  for (const f of failures.slice(0, 50)) {
    console.error(`  [${f.format}] ${f.expr}: ${f.message}`)
  }
  process.exitCode = 1
} else {
  Object.assign(mathml, latexMathml)
  Object.assign(mathmlBlock, latexMathmlBlock)
  Object.assign(latex, latexLatex)

  mkdirSync(generatedDir, { recursive: true })
  writeFileSync(cachePath, JSON.stringify({
    schemaVersion: MATH_CACHE_SCHEMA_VERSION,
    rendererVersion: MATH_RENDERER_VERSION,
    plurimathVersion,
    sources,
    counts: {
      asciimath: asciimathExprs.size,
      latex: latexExprs.size,
      diagnostics: diagnostics.length,
    },
    mathml,
    mathmlBlock,
    latex,
  }))
  console.log(`[math] Rendered ${asciimathExprs.size + latexExprs.size} expressions`)
  console.log(`[math] Cache written to ${cachePath}`)
}
