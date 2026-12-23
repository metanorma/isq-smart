import { foldText, highlightText } from './text'

export class LocalFilter<T> {
  constructor(
    private readonly items: readonly T[],
    private readonly fields: (keyof T)[],
  ) {}

  filter(query: string): T[] {
    const q = foldText(query).trim()
    if (!q) return [...this.items]
    return this.items.filter(item =>
      this.fields.some(field => {
        const val = item[field]
        if (val == null) return false
        if (Array.isArray(val)) return val.some(v => foldText(String(v)).includes(q))
        return foldText(String(val)).includes(q)
      })
    )
  }

  highlight(text: string, query: string): string {
    return highlightText(text, query)
  }

  paginate(items: readonly T[], limit: number): T[] {
    return items.slice(0, limit)
  }
}
