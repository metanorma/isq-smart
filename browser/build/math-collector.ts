import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RawEntry } from './types'

export const MATH_CACHE_SCHEMA_VERSION = 2
export const MATH_RENDERER_VERSION = 4

const ASCIIMATH_BLOCK = /\[stem(?:%unnumbered)?\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const LATEX_BLOCK = /\[latexmath(?:%unnumbered)?\]\n\+{4}\n([\s\S]*?)\n\+{4}/g
const STEM_WRAP = /^stem:\[([^\]]+)\]$/
const LATEX_WRAP = /^latexmath:\[([^\]]+)\]$/

interface MathCacheFile {
  schemaVersion?: number
  rendererVersion?: number
  plurimathVersion?: string
  mathml?: Record<string, string>
  mathmlBlock?: Record<string, string>
  latex?: Record<string, string>
}

const ASCIIMATH_KNOWN = new Set([
  'sin', 'cos', 'tan', 'csc', 'sec', 'cot', 'sinh', 'cosh', 'tanh',
  'log', 'ln', 'exp', 'det', 'mod', 'gcd', 'lcm', 'min', 'max',
  'abs', 'ceil', 'floor', 'norm', 'sqrt', 'root', 'sum', 'prod', 'int', 'oint',
  'del', 'grad', 'sub', 'sup', 'deg', 'oo',
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta',
  'theta', 'vartheta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi',
  'omicron', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi',
  'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi',
  'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega',
  'bb', 'ii', 'sf', 'tt', 'fr', 'cc', 'hat', 'bar', 'vec', 'dot', 'ddot', 'tilde', 'ul', 'rm',
])

function quoteMultiLetter(expr: string): string {
  const quoted: string[] = []
  let result = expr.replace(/"([^"]*)"/g, (m) => {
    quoted.push(m)
    return `\x00${quoted.length - 1}\x00`
  })
  result = result.replace(/([a-zA-Z]{2,})/g, (m) => {
    if (ASCIIMATH_KNOWN.has(m)) return m
    return `"${m}"`
  })
  result = result.replace(/\x00(\d+)\x00/g, (_, i) => quoted[parseInt(i)])
  return result
}

export const MathCollector = {
  collect(entries: RawEntry[]): Set<string> {
    const exprs = new Set<string>()

    const collectInline = (text: string, prefix: string) => {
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
        if (expr) exprs.add(expr)
        from = end + 1
      }
    }

    const collectFrom = (obj: Record<string, string | undefined> | undefined) => {
      if (!obj) return
      for (const text of Object.values(obj)) {
        if (typeof text !== 'string') continue
        collectInline(text, 'stem:')
        collectInline(text, 'latexmath:')
        for (const re of [ASCIIMATH_BLOCK, LATEX_BLOCK]) {
          re.lastIndex = 0
          let m
          while ((m = re.exec(text)) !== null) exprs.add(m[1].trim())
        }
      }
    }

    for (const entry of entries) {
      entry.symbols?.forEach(s => {
        if (LATEX_WRAP.test(s)) exprs.add(s.replace(LATEX_WRAP, '$1'))
        else exprs.add(s.replace(STEM_WRAP, '$1'))
      })
      entry.units?.forEach(u => u.symbol?.forEach(s => {
        if (LATEX_WRAP.test(s)) exprs.add(s.replace(LATEX_WRAP, '$1'))
        else exprs.add(s.replace(STEM_WRAP, '$1'))
      }))
      collectFrom(entry.def as unknown as Record<string, string | undefined>)
      if (entry.remarks) collectFrom(entry.remarks as unknown as Record<string, string | undefined>)
    }
    return exprs
  },

  async render(exprs: Set<string>): Promise<{
    mathml: Record<string, string>
    mathmlBlock: Record<string, string>
    latex: Record<string, string>
  }> {
    const cachePath = resolve(this.generatedDir, 'math-cache.json')
    let cache: MathCacheFile
    try {
      cache = JSON.parse(readFileSync(cachePath, 'utf-8')) as MathCacheFile
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`[math] Missing pre-rendered cache at ${cachePath}. Run node scripts/render-math.mjs.`)
      }
      throw error
    }
    if (
      cache.schemaVersion !== MATH_CACHE_SCHEMA_VERSION
      || cache.rendererVersion !== MATH_RENDERER_VERSION
      || !cache.plurimathVersion
      || !cache.mathml
      || !cache.mathmlBlock
      || !cache.latex
    ) {
      throw new Error(`[math] Stale or invalid math cache at ${cachePath}. Run node scripts/render-math.mjs.`)
    }
    const mathml: Record<string, string> = {}
    const mathmlBlock: Record<string, string> = {}
    const latex: Record<string, string> = {}
    const missing: string[] = []
    for (const expr of exprs) {
      const hasMathml = Boolean(cache.mathml[expr])
      const hasBlock = Boolean(cache.mathmlBlock[expr])
      const hasLatex = Boolean(cache.latex[expr])
      if (!hasMathml && !hasBlock && !hasLatex) {
        missing.push(expr)
        continue
      }
      if (hasMathml) mathml[expr] = cache.mathml[expr]
      if (hasBlock) mathmlBlock[expr] = cache.mathmlBlock[expr]
      if (hasLatex) latex[expr] = cache.latex[expr]
    }
    if (missing.length) {
      throw new Error(
        `[math] Cache at ${cachePath} is missing ${missing.length} expression(s): `
        + missing.slice(0, 10).join(', ') + (missing.length > 10 ? ', …' : ''),
      )
    }
    return { mathml, mathmlBlock, latex }
  },

  generatedDir: '' as string,
}
