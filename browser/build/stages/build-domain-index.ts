import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RawEntry } from '../types'

export function buildDomainIndex(
  allEntries: RawEntry[],
  globalMathCache: Record<string, string>,
  generatedDir: string,
): void {
  const STEM_WRAP_RE = /^stem:\[([^\]]+)\]$/
  const STEM_INLINE_RE = /stem:\[([^\]]+)\]/g

  type IndexItem = {
    i: string; n: string; t: string; s: string[]; u: string[]; p: string; d: string
    fn: string; fd: string
  }
  const qIndex: IndexItem[] = []
  const mIndex: IndexItem[] = []
  const cleanText = (text: string | undefined) =>
    (text ?? '').replace(STEM_INLINE_RE, (_, expr) => expr.replace(/^"|"$/g, ''))

  for (const e of allEntries) {
    const pk = e.part.toString()
    const item: IndexItem = {
      i: e.id,
      n: e.num,
      t: cleanText(e.designations[0]?.designation.en?.text),
      s: (e.symbols ?? []).map(s => s.replace(STEM_WRAP_RE, '$1')),
      u: (e.units ?? []).flatMap(u => (u.symbol ?? []).map(s => s.replace(STEM_WRAP_RE, '$1'))),
      p: pk,
      d: cleanText(e.def?.en),
      fn: e.designations.map(d => cleanText(d.designation.fr?.text)).filter(Boolean).join(' '),
      fd: cleanText(e.def?.fr),
    }
    if (pk.startsWith('2-')) mIndex.push(item)
    else qIndex.push(item)
  }

  const allSymbols = new Set<string>()
  const allUnitSymbols = new Set<string>()
  for (const e of allEntries) {
    e.symbols?.forEach(s => allSymbols.add(s.replace(STEM_WRAP_RE, '$1')))
    e.units?.forEach(u => u.symbol?.forEach(s => allUnitSymbols.add(s.replace(STEM_WRAP_RE, '$1'))))
  }
  const symbolCache: Record<string, string> = {}
  for (const sym of [...allSymbols, ...allUnitSymbols]) {
    if (globalMathCache[sym]) symbolCache[sym] = globalMathCache[sym]
  }

  writeFileSync(
    resolve(generatedDir, 'domain-index.ts'),
    `export const quantitiesIndex = ${JSON.stringify(qIndex)}\n`
    + `export const mathIndex = ${JSON.stringify(mIndex)}\n`,
  )

  // Separate module so consumers needing only the MathML cache do not
  // download the search indexes (and vice versa).
  writeFileSync(
    resolve(generatedDir, 'symbol-cache.ts'),
    `export const symbolCache = ${JSON.stringify(symbolCache)} as Record<string, string>\n`,
  )
}
