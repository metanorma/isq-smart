import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { buildKinds } from '../stages/build-kinds'
import { UnitsDbModel } from '../model/UnitsDbModel'
import type { RawEntry } from '../types'
import type { BuildContext } from '../buildContext'

let tmpDir: string
const model = UnitsDbModel.load(resolve(__dirname, '..', '..', '..', 'unitsdb'))

beforeAll(() => {
  tmpDir = mkdtempSync(resolve(tmpdir(), 'isq-kinds-'))
})

afterAll(() => {
  rmSync(tmpDir, { recursive: true, force: true })
})

function makeCtx(): BuildContext {
  return {
    paths: {} as unknown,
    isExcluded: () => false,
    routes: new Set<string>(['/']),
  } as BuildContext
}

function makeEntry(id: string, part: string, unitSymbol?: string): RawEntry {
  return {
    part,
    id,
    num: id.replace('t', ''),
    designations: [{ designation: { en: { text: id } } }],
    def: { en: `${id} definition` },
    units: unitSymbol ? [{ en: 'unit', symbol: [unitSymbol] }] : [],
  }
}

describe('buildKinds', () => {
  it('groups quantities by dimension', () => {
    const entries: RawEntry[] = [
      makeEntry('t3-1.1', '3', 'm'),
      makeEntry('t3-1.2', '3', 'm'),
      makeEntry('t3-3', '3', 'm*s^(-1)'),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)

    expect(result.kinds.length).toBe(2)

    const lengthKind = result.kinds.find(k => k.dimensionVector === 'L')
    expect(lengthKind).toBeDefined()
    expect(lengthKind!.quantityIds).toContain('t3-1.1')
    expect(lengthKind!.quantityIds).toContain('t3-1.2')

    const velocityKind = result.kinds.find(k => k.dimensionVector === 'L T⁻¹')
    expect(velocityKind).toBeDefined()
    expect(velocityKind!.quantityIds).toContain('t3-3')
  })

  it('links quantities to their kind via quantityToKind', () => {
    const entries: RawEntry[] = [
      makeEntry('t3-1.1', '3', 'm'),
      makeEntry('t3-3', '3', 'm/s'),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)

    expect(result.quantityToKind['t3-1.1']).toMatch(/^kind-/)
    expect(result.quantityToKind['t3-3']).toMatch(/^kind-/)
    expect(result.quantityToKind['t3-1.1']).not.toBe(result.quantityToKind['t3-3'])
  })

  it('parses compound unit expressions with exponents', () => {
    const entries: RawEntry[] = [
      makeEntry('t4-1', '4', 'kg*m^(-1)*s^(-2)'),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)
    const pressureKind = result.kinds.find(k => k.dimensionVector === 'L⁻¹ M T⁻²')
    expect(pressureKind).toBeDefined()
    expect(pressureKind!.quantityIds).toContain('t4-1')
  })

  it('handles dimensionless units', () => {
    const entries: RawEntry[] = [
      makeEntry('t11-4.1', '11', '1'),
      makeEntry('t11-4.2', '11', ''),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)
    const dimlessKind = result.kinds.find(k => k.dimensionVector === '')
    expect(dimlessKind).toBeDefined()
    expect(dimlessKind!.quantityIds).toContain('t11-4.1')
    expect(dimlessKind!.quantityIds).toContain('t11-4.2')
    expect(result.noUnits).toContain('t11-4.2')
  })

  it('excludes unresolved units from dimensionless and reports them', () => {
    const entries: RawEntry[] = [
      makeEntry('t11-4.1', '11', '1'),
      {
        ...makeEntry('t9-33', '9'),
        units: [{ en: 'equilibrium constant', symbol: ['stem:["unitsml(Pa)"^(sum nu_"B")]'] }],
      },
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)
    const dimless = result.kinds.find(k => k.dimensionVector === '')
    expect(dimless?.quantityIds).toEqual(['t11-4.1'])
    expect(result.unresolved.map(e => e.id)).toEqual(['t9-33'])
    expect(result.quantityToKind['t9-33']).toBeUndefined()
  })

  it('fails on unknown unresolved units', () => {
    const entries: RawEntry[] = [{
      ...makeEntry('t3-999', '3'),
      units: [{ en: 'mystery', symbol: ['mystery-unit-xyz'] }],
    }]
    expect(() => buildKinds(entries, makeCtx(), tmpDir, model))
      .toThrow(/unresolved units/)
  })

  it('derives dimension labels from the UnitsDB model', () => {
    const entries: RawEntry[] = [
      makeEntry('t3-1.1', '3', 'm'),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)
    const lengthKind = result.kinds[0]
    expect(lengthKind.prefLabel.en).toBe('length-type quantities')
  })

  it('auto-generates labels for unmapped dimensions', () => {
    const entries: RawEntry[] = [
      makeEntry('t-x', '3', 'cd*kg^(-1)*m^(-2)*s^(3)'),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)
    const kind = result.kinds[0]
    expect(kind.prefLabel.en).toContain('quantities')
  })

  it('resolves compound, prefixed and context-ambiguous model units', () => {
    const named = (id: string, part: string, unit: string, symbol: string): RawEntry => ({
      ...makeEntry(id, part, symbol),
      units: [{ en: unit, symbol: [symbol] }],
    })
    const entries: RawEntry[] = [
      named('t5-2', '5', 'degree Celsius', 'degC'),
      named('t5-16.1', '5', 'joule per kilogram kelvin', 'J/(kg*K)'),
      named('t6-46', '6', 'ohm', 'Ohm'),
      named('t7-2.2', '7', 'joule per nanometre', 'J/nm'),
      named('t3-26.2', '3', 'radian per metre', 'rad*m^(-1)'),
      named('t9-4', '9', 'gram per mole', 'g/mol'),
    ]
    const result = buildKinds(entries, makeCtx(), tmpDir, model)
    const vectorOf = (id: string) => result.kinds.find(k => k.quantityIds.includes(id))?.dimensionVector
    expect(vectorOf('t5-2')).toBe('Θ')
    expect(vectorOf('t5-16.1')).toBe('L² T⁻² Θ⁻¹')
    expect(vectorOf('t6-46')).toBe('L² M T⁻³ I⁻²')
    expect(vectorOf('t7-2.2')).toBe('L M T⁻²')
    expect(vectorOf('t3-26.2')).toBe('L⁻¹ φ')
    expect(vectorOf('t9-4')).toBe('M N⁻¹')
  })

  it('adds /kinds and /kinds/[slug] routes', () => {
    const entries: RawEntry[] = [makeEntry('t3-1.1', '3', 'm')]
    const ctx = makeCtx()
    buildKinds(entries, ctx, tmpDir, model)
    expect(ctx.routes.has('/kinds')).toBe(true)
    expect([...ctx.routes].some(r => r.startsWith('/kinds/'))).toBe(true)
  })
})
