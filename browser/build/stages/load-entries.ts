import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { load as yamlLoad } from 'js-yaml'
import type { RawEntry } from '../types'
import type { BuildContext } from '../buildContext'
import { selectLatestEditions as selectLatest } from '../../scripts/entries-model.mjs'

export function selectLatestEditions(entries: readonly RawEntry[]): RawEntry[] {
  return selectLatest(entries) as RawEntry[]
}

export function loadEntries(datasetDir: string): { quantities: RawEntry[]; math: RawEntry[] } {
  const load = (file: string) =>
    yamlLoad(readFileSync(resolve(datasetDir, file), 'utf-8')) as RawEntry[]
  return {
    quantities: selectLatestEditions(load('quantities.yaml')),
    math: selectLatestEditions(load('math.yaml')),
  }
}

export function filterEntries(
  raw: { quantities: RawEntry[]; math: RawEntry[] },
  ctx: BuildContext,
): RawEntry[] {
  return [...raw.quantities, ...raw.math].filter(e => !ctx.isExcluded(e.part.toString()))
}
