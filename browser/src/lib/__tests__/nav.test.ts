import { describe, it, expect } from 'vitest'
import { getCoreLinks, getSecondaryEntries, getNavLinks, isActive, isNavGroup } from '../nav'
import type { NavEntry, NavGroup } from '../nav'

const coreLinks = getCoreLinks()
const secondaryEntries = getSecondaryEntries()
const navLinks = getNavLinks()

describe('nav link arrays', () => {
  it('coreLinks contains math, quantities, kinds, units, dimensions', () => {
    expect(coreLinks.map(l => l.to)).toEqual(['/quantities', '/math', '/units'])
  })

  it('every nav link has an i18nKey', () => {
    for (const link of navLinks) {
      expect(link.i18nKey).toBeTruthy()
      expect(link.i18nKey.length).toBeGreaterThan(0)
    }
  })

  it('secondaryEntries: one Explore group', () => {
    const labels = secondaryEntries.map(e => (isNavGroup(e) ? `${e.label} (group)` : e.label))
    expect(labels).toEqual(['Explore (group)'])
  })

  it('Ontology lives in Explore Services', () => {
    const explore = secondaryEntries.find(e => isNavGroup(e)) as NavGroup | undefined
    expect(explore!.sections![2].items[0].to).toBe('/ontology')
    expect(coreLinks.map(l => l.to)).not.toContain('/ontology')
  })

  it('Explore dropdown groups Learn, Data and Services sections', () => {
    const explore = secondaryEntries.find(e => isNavGroup(e)) as NavGroup | undefined
    expect(explore).toBeDefined()
    expect(explore!.sections!.map(sec => sec.label)).toEqual(['Learn', 'Data', 'Services'])
    expect(explore!.sections![0].items.map(i => i.to)).toEqual(['/about', '/about/emblem', '/about/history', '/about/ecosystem', '/methodology'])
    expect(explore!.sections![1].items.map(i => i.to)).toEqual(['/kinds', '/dimensions', '/terminology'])
    expect(explore!.sections![2].items.map(i => i.to)).toEqual(['/ontology', '/documents', '/presentations', '/reference'])
  })

  it('kinds, dimensions and terminology are reachable from Explore, not the core header', () => {
    const all = navLinks.map(l => l.to)
    expect(all).toContain('/kinds')
    expect(all).toContain('/dimensions')
    expect(all).toContain('/terminology')
    expect(coreLinks.map(l => l.to)).not.toContain('/kinds')
    expect(coreLinks.map(l => l.to)).not.toContain('/dimensions')
  })

  it('navLinks is the flattened concatenation of core + secondary', () => {
    const expected = [
      ...coreLinks,
      ...secondaryEntries.flatMap(e => (isNavGroup(e) ? e.items : [e])),
    ]
    expect(navLinks).toEqual(expected)
  })

  it('every link has a label', () => {
    for (const link of navLinks) {
      expect(link.label).toBeTruthy()
      expect(link.label.length).toBeGreaterThan(0)
    }
  })
})

describe('isNavGroup type guard', () => {
  it('identifies NavGroup entries', () => {
    const group: NavEntry = { label: 'Test', i18nKey: 'test', items: [] }
    expect(isNavGroup(group)).toBe(true)
  })

  it('rejects NavLink entries', () => {
    const link: NavEntry = { to: '/test', label: 'Test', i18nKey: 'test' }
    expect(isNavGroup(link)).toBe(false)
  })
})

describe('isActive', () => {
  it('matches exact path', () => {
    expect(isActive('/quantities', '/quantities')).toBe(true)
  })

  it('matches child paths', () => {
    expect(isActive('/quantities/part-3/t3-1.1', '/quantities')).toBe(true)
  })

  it('does not match sibling paths', () => {
    expect(isActive('/quantities', '/math')).toBe(false)
  })

  it('does not partial-match different sections', () => {
    expect(isActive('/quantities', '/units')).toBe(false)
  })

  it('handles root path', () => {
    expect(isActive('/', '/')).toBe(true)
  })

  it('does not match / for /quantities', () => {
    expect(isActive('/quantities', '/')).toBe(false)
  })
})
