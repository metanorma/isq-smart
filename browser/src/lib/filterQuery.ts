export function readFilterQuery(param = 'q'): string {
  if (typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get(param) ?? ''
}

export function writeFilterQuery(value: string, param = 'q'): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  const trimmed = value.trim()
  if (trimmed) url.searchParams.set(param, trimmed)
  else url.searchParams.delete(param)
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
}
