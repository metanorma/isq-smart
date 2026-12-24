import { afterEach, describe, it, expect } from 'vitest'
import { asset } from '../asset'

describe('asset', () => {
  it('resolves a simple path', () => {
    const result = asset('/img/logo.svg')
    expect(result).toMatch(/img\/logo\.svg$/)
  })

  it('handles path without leading slash', () => {
    expect(asset('img/logo.svg')).toBe(asset('/img/logo.svg'))
  })

  it('handles multiple leading slashes', () => {
    expect(asset('///img/logo.svg')).toBe(asset('/img/logo.svg'))
  })

  it('produces no double slashes in output', () => {
    const result = asset('/img/logo.svg')
    expect(result).not.toContain('//')
  })

  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('localizes page links on French routes but leaves assets and exports alone', () => {
    window.history.replaceState({}, '', '/fr/quantities/part-4')
    expect(asset('/quantities/part-4/t4-1')).toMatch(/\/fr\/quantities\/part-4\/t4-1$/)
    expect(asset('/img/logo.svg')).toMatch(/\/img\/logo\.svg$/)
    expect(asset('/quantities/part-4/t4-1.ttl')).toMatch(/\/quantities\/part-4\/t4-1\.ttl$/)
  })
})
