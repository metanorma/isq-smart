import { describe, expect, it } from 'vitest'
import {
  MAX_RECENT_ENTRIES,
  RECENT_ENTRIES_KEY,
  createRecentEntry,
  readRecentEntries,
  recordRecentEntry,
} from '../recentEntries'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value) },
  }
}

describe('recent entries persistence', () => {
  it('records entries, deduplicates by id and caps the list', () => {
    const storage = memoryStorage()
    for (let i = 0; i < MAX_RECENT_ENTRIES + 3; i++) {
      recordRecentEntry(storage, createRecentEntry({
        id: `t${i}`, num: `${i}`, name: `Entry ${i}`, partKey: '4', href: `/q/${i}`,
      }))
    }
    const stored = readRecentEntries(storage.getItem(RECENT_ENTRIES_KEY))
    expect(stored).toHaveLength(MAX_RECENT_ENTRIES)
    expect(stored[0]!.id).toBe(`t${MAX_RECENT_ENTRIES + 2}`)

    recordRecentEntry(storage, createRecentEntry({
      id: 't0', num: '0', name: 'Entry 0', partKey: '4', href: '/q/0',
    }))
    const reordered = readRecentEntries(storage.getItem(RECENT_ENTRIES_KEY))
    expect(reordered[0]!.id).toBe('t0')
    expect(reordered.filter(entry => entry.id === 't0')).toHaveLength(1)
  })

  it('tolerates corrupt or malformed stored values', () => {
    expect(readRecentEntries('not json')).toEqual([])
    expect(readRecentEntries('{"id":"x"}')).toEqual([])
    expect(readRecentEntries('[{"id":1}]')).toEqual([])
    const storage = memoryStorage()
    storage.setItem(RECENT_ENTRIES_KEY, '{oops')
    const result = recordRecentEntry(storage, createRecentEntry({
      id: 't1', num: '1', name: 'One', partKey: '4', href: '/q/1',
    }))
    expect(result).toHaveLength(1)
  })
})
