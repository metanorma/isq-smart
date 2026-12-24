export interface RecentEntry {
  id: string
  num: string
  name: string
  partKey: string
  href: string
  ts: number
}

export const RECENT_ENTRIES_KEY = 'recent-entries'
export const MAX_RECENT_ENTRIES = 12

export function readRecentEntries(raw: string | null): RecentEntry[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is RecentEntry =>
      !!item
      && typeof item === 'object'
      && typeof (item as RecentEntry).id === 'string'
      && typeof (item as RecentEntry).href === 'string',
    )
  } catch {
    return []
  }
}

export function recordRecentEntry(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  item: RecentEntry,
): RecentEntry[] {
  const existing = readRecentEntries(storage.getItem(RECENT_ENTRIES_KEY))
  const next = [item, ...existing.filter(entry => entry.id !== item.id)].slice(0, MAX_RECENT_ENTRIES)
  try {
    storage.setItem(RECENT_ENTRIES_KEY, JSON.stringify(next))
  } catch {
    // Storage may be unavailable or full; recent tracking is best-effort.
  }
  return next
}

export function createRecentEntry(input: Omit<RecentEntry, 'ts'>, ts = Date.now()): RecentEntry {
  return { ...input, ts }
}
