import { asset } from './asset'
import type { Locale } from '../i18n/locale'

export interface NavLink {
  to: string
  label: string
  i18nKey: string
}

export interface NavGroup {
  label: string
  i18nKey: string
  items: NavLink[]
  sections?: { label: string; labelKey: string; items: NavLink[] }[]
}

export type NavEntry = NavLink | NavGroup

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return 'items' in entry
}

const _coreLinks: NavLink[] = [
  { to: '/quantities', label: 'Quantities', i18nKey: 'nav.quantities' },
  { to: '/math', label: 'Math', i18nKey: 'nav.math' },
  { to: '/units', label: 'Units', i18nKey: 'nav.units' },
]

const learnItems: NavLink[] = [
  { to: '/about', label: 'About ISO 80000', i18nKey: 'nav_item.about' },
  { to: '/about/emblem', label: 'Emblem', i18nKey: 'page.about.nav.emblem' },
  { to: '/about/history', label: 'History', i18nKey: 'page.about.nav.history' },
  { to: '/about/ecosystem', label: 'Ecosystem', i18nKey: 'page.about.nav.ecosystem' },
  { to: '/methodology', label: 'Methodology', i18nKey: 'nav_item.methodology' },
]

const dataItems: NavLink[] = [
  { to: '/kinds', label: 'Kinds', i18nKey: 'nav.kinds' },
  { to: '/dimensions', label: 'Dimensions', i18nKey: 'nav.dimensions' },
  { to: '/terminology', label: 'Terminology', i18nKey: 'nav_item.terminology' },
]

const serviceItems: NavLink[] = [
  { to: '/ontology', label: 'Ontology', i18nKey: 'nav_item.ontology' },
  { to: '/documents', label: 'Publications', i18nKey: 'nav_item.publications' },
  { to: '/presentations', label: 'Presentations', i18nKey: 'nav_item.presentations' },
  { to: '/reference', label: 'Reference', i18nKey: 'nav_item.reference' },
]

const _secondaryEntries: NavEntry[] = [
  {
    label: 'Explore',
    i18nKey: 'nav_group.explore',
    items: [...learnItems, ...dataItems, ...serviceItems],
    sections: [
      { label: 'Learn', labelKey: 'nav_section.learn', items: learnItems },
      { label: 'Data', labelKey: 'nav_section.data', items: dataItems },
      { label: 'Services', labelKey: 'nav_section.services', items: serviceItems },
    ],
  },
]

function applyAsset(entry: NavEntry, locale?: Locale): NavEntry {
  if (isNavGroup(entry)) {
    return {
      label: entry.label,
      i18nKey: entry.i18nKey,
      items: entry.items.map(i => ({ ...i, to: asset(i.to, locale) })),
      sections: entry.sections?.map(s => ({ ...s, items: s.items.map(i => ({ ...i, to: asset(i.to, locale) })) })),
    }
  }
  return { ...entry, to: asset(entry.to, locale) }
}

export function getCoreLinks(locale?: Locale): readonly NavLink[] {
  return _coreLinks.map(l => ({ ...l, to: asset(l.to, locale) }))
}

export function getSecondaryEntries(locale?: Locale): readonly NavEntry[] {
  return _secondaryEntries.map(e => applyAsset(e, locale))
}

export function getNavLinks(locale?: Locale): readonly NavLink[] {
  const core = getCoreLinks(locale)
  return [
    ...core,
    ...getSecondaryEntries(locale).flatMap(e => (isNavGroup(e) ? e.items : [e])),
  ]
}

export function isActive(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(path + '/')
}
