import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { UnitsDbModel } from '../model/UnitsDbModel'
import { formatVector } from '../model/DimensionVector'

const model = UnitsDbModel.load(resolve(__dirname, '..', '..', '..', 'unitsdb'))

describe('UnitsDbModel', () => {
  it('fails fast on missing or corrupt UnitsDB inputs', () => {
    const dir = mkdtempSync(resolve(tmpdir(), 'isq-unitsdb-'))
    try {
      expect(() => UnitsDbModel.load(dir)).toThrow(/Missing required input units\.yaml/)
      writeFileSync(resolve(dir, 'units.yaml'), 'units: [\ninvalid')
      expect(() => UnitsDbModel.load(dir)).toThrow(/Invalid YAML in units\.yaml/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('validates and requires a consistent UnitsDB schema_version', () => {
    const dir = mkdtempSync(resolve(tmpdir(), 'isq-unitsdb-schema-'))
    try {
      const write = (name: string, data: Record<string, unknown>) =>
        writeFileSync(resolve(dir, name), JSON.stringify(data))
      write('units.yaml', { units: [] })
      write('quantities.yaml', { schema_version: '2.2.0', quantities: [] })
      write('dimensions.yaml', { schema_version: '2.2.0', dimensions: [] })
      write('prefixes.yaml', { schema_version: '2.2.0', prefixes: [] })
      expect(() => UnitsDbModel.load(dir)).toThrow(/Missing schema_version in units\.yaml/)
      write('units.yaml', { schema_version: '2.2.0', units: [] })
      write('prefixes.yaml', { schema_version: '2.3.0', prefixes: [] })
      expect(() => UnitsDbModel.load(dir)).toThrow(/Inconsistent schema_version/)
      write('prefixes.yaml', { schema_version: '1.0.0', prefixes: [] })
      expect(() => UnitsDbModel.load(dir)).toThrow(/Unsupported schema_version/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('prefers current units over historic realizations for shared symbols', () => {
    const synthetic = new UnitsDbModel({
      units: [
        { short: 'old', names: [{ value: 'old', lang: 'en' }], symbols: [{ ascii: 'x' }], status: 'historic' },
        { short: 'current', names: [{ value: 'current', lang: 'en' }], symbols: [{ ascii: 'x' }] },
      ],
      quantities: [],
      dimensions: [],
      prefixes: [],
    })
    expect(synthetic.findUnit(undefined, ['x'])?.shortName).toBe('current')
  })

  it('resolves base and derived unit expressions', () => {
    const cases: [string, string, string][] = [
      ['metre', 'm', 'L'],
      ['kilogram per cubic metre', 'kg*m^(-3)', 'L⁻³ M'],
      ['joule per kilogram kelvin', 'J/(kg*K)', 'L² T⁻² Θ⁻¹'],
      ['mole per kilogram', 'mol/kg', 'M⁻¹ N'],
      ['ohm metre', 'Ohm*m', 'L³ M T⁻³ I⁻²'],
      ['degree Celsius', 'degC', 'Θ'],
      ['joule per nanometre', 'J/nm', 'L M T⁻²'],
      ['per second', 's^(-1)', 'T⁻¹'],
      ['radian per metre', 'rad*m^(-1)', 'L⁻¹ φ'],
      ['gram per mole', 'g/mol', 'M N⁻¹'],
      ['dimensionless', '1', ''],
    ]
    for (const [name, symbol, expected] of cases) {
      const vector = model.resolveUnitDimension({ en: name, symbol: [symbol] })
      expect(vector, `${name} (${symbol})`).not.toBeNull()
      expect(formatVector(vector!), `${name} (${symbol})`).toBe(expected)
    }
  })

  it('handles stem-wrapped and AsciiMath-slash symbols', () => {
    expect(formatVector(model.resolveUnitDimension({ en: 'joule per square metre', symbol: ['stem:["J/m^2"]'] })!)).toBe('M T⁻²')
    expect(formatVector(model.resolveUnitDimension({ en: 'byte per second', symbol: ['stem:["B"//"s"]'] })!)).toBe('T⁻¹')
  })

  it('produces model-derived kind labels', () => {
    const length = model.resolveUnitDimension({ en: 'metre', symbol: ['m'] })!
    expect(model.kindLabel(length).en).toBe('length-type quantities')
    expect(model.kindLabel(length).fr).toBe('grandeurs de type longueur')
    expect(model.kindLabel({}).en).toBe('dimensionless quantities')
  })

  it('resolves units to UnitsDB dimension references', () => {
    const vector = model.resolveUnitDimension({ en: 'ohm', symbol: ['Ohm'] })!
    expect(model.dimensionRefForVector(vector)).toEqual({ ref: 'd:electric_resistance', slug: 'electric_resistance' })
  })
})
