/**
 * Dimension vector value object shared by the build pipeline.
 * Base dimension order and symbols are the model's canonical ISQ basis.
 */

export const BASE_DIMENSIONS = [
  { key: 'length', symbol: 'L' },
  { key: 'mass', symbol: 'M' },
  { key: 'time', symbol: 'T' },
  { key: 'electric_current', symbol: 'I' },
  { key: 'thermodynamic_temperature', symbol: 'Θ' },
  { key: 'amount_of_substance', symbol: 'N' },
  { key: 'luminous_intensity', symbol: 'J' },
  { key: 'plane_angle', symbol: 'φ' },
] as const

export type BaseDimensionKey = (typeof BASE_DIMENSIONS)[number]['key']
export type DimensionVector = Partial<Record<BaseDimensionKey, number>>

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'

export function superscriptPower(n: number): string {
  if (n === 0) return ''
  const sign = n < 0 ? '⁻' : ''
  return sign + String(Math.abs(n)).split('').map(ch => SUPERSCRIPT_DIGITS[Number(ch)] ?? '').join('')
}

export function emptyVector(): DimensionVector {
  return {}
}

export function cleanVector(vector: DimensionVector): DimensionVector {
  const out: DimensionVector = {}
  for (const { key } of BASE_DIMENSIONS) {
    const power = vector[key]
    if (power && Number.isFinite(power)) out[key] = power
  }
  return out
}

export function mergeVector(target: DimensionVector, source: DimensionVector, multiplier = 1): DimensionVector {
  for (const { key } of BASE_DIMENSIONS) {
    const power = source[key]
    if (!power) continue
    const next = (target[key] ?? 0) + power * multiplier
    if (next === 0) delete target[key]
    else target[key] = next
  }
  return target
}

export function scaleVector(vector: DimensionVector, power: number): DimensionVector {
  const out: DimensionVector = {}
  for (const { key } of BASE_DIMENSIONS) {
    const p = vector[key]
    if (p) out[key] = p * power
  }
  return cleanVector(out)
}

export function formatVector(vector: DimensionVector): string {
  const parts: string[] = []
  for (const { key, symbol } of BASE_DIMENSIONS) {
    const power = vector[key]
    if (!power) continue
    parts.push(power === 1 ? symbol : `${symbol}${superscriptPower(power)}`)
  }
  return parts.join(' ')
}

export function vectorNotationKey(notation: string): string {
  const trimmed = notation.trim().replace(/\s+/g, ' ')
  return trimmed === '1' ? '' : trimmed
}

export function slugifyVector(notation: string): string {
  const key = vectorNotationKey(notation)
  if (!key) return 'dimensionless'
  return key
    .replace(/ /g, '-')
    .replace(/⁻/g, '-')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, ch => String(SUPERSCRIPT_DIGITS.indexOf(ch)))
    .toLowerCase()
}
