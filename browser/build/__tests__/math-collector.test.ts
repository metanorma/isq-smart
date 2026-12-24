import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { MathCollector, MATH_CACHE_SCHEMA_VERSION, MATH_RENDERER_VERSION } from '../math-collector'

let dir: string

beforeEach(() => {
  dir = mkdtempSync(resolve(tmpdir(), 'isq-math-'))
  MathCollector.generatedDir = dir
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

function writeCache(mathml: Record<string, string>, latex: Record<string, string> = {}) {
  writeFileSync(resolve(dir, 'math-cache.json'), JSON.stringify({
    schemaVersion: MATH_CACHE_SCHEMA_VERSION,
    rendererVersion: MATH_RENDERER_VERSION,
    plurimathVersion: '1.0.4',
    mathml,
    mathmlBlock: {},
    latex,
  }))
}

describe('MathCollector.render', () => {
  it('fails instead of returning empty maps when the cache is missing', async () => {
    await expect(MathCollector.render(new Set(['x'])))
      .rejects.toThrow(/Missing pre-rendered cache/)
  })

  it('fails when the cache is stale', async () => {
    writeFileSync(resolve(dir, 'math-cache.json'), JSON.stringify({ schemaVersion: 0 }))
    await expect(MathCollector.render(new Set(['x'])))
      .rejects.toThrow(/Stale or invalid math cache/)
  })

  it('fails when requested expressions are missing from the cache', async () => {
    writeCache({ x: '<math/>' })
    await expect(MathCollector.render(new Set(['x', 'missing-expr'])))
      .rejects.toThrow(/missing 1 expression/)
  })

  it('returns cached expressions when coverage is complete', async () => {
    writeCache({ x: '<math/>' }, { x: 'x' })
    const result = await MathCollector.render(new Set(['x']))
    expect(result.mathml.x).toBe('<math/>')
  })
})
