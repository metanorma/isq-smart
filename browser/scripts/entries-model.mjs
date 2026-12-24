// Canonical dataset entry selection shared by build stages and prebuild scripts.

export function editionYear(edition) {
  if (edition == null) return 0
  const match = String(edition).match(/\d{4}/)
  return match ? Number(match[0]) : 0
}

/** Keep one canonical entry per id: the latest edition, preserving first-seen order. */
export function selectLatestEditions(entries) {
  if (!Array.isArray(entries)) return []
  const byId = new Map()
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || entry.id == null) continue
    const existing = byId.get(entry.id)
    if (!existing || editionYear(entry.edition) >= editionYear(existing.edition)) {
      byId.set(entry.id, entry)
    }
  }
  return [...byId.values()]
}
