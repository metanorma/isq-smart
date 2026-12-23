import { describe, it, expect } from 'vitest'
import { serializeJsonLd } from '../serialization'

describe('serializeJsonLd', () => {
  it('escapes angle brackets so embedded JSON-LD cannot close the script tag', () => {
    const data = { '@id': 'https://example.org/x', label: '</script><script>alert(1)</script>' }
    const serialized = serializeJsonLd(data)
    expect(serialized).not.toContain('</script>')
    expect(serialized).toContain('\\u003c/script>')
    expect(JSON.parse(serialized)).toEqual(data)
  })
})
