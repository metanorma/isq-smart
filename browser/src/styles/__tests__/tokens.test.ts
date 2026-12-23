import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(process.cwd(), 'src/styles/main.css'), 'utf8')
const footer = readFileSync(resolve(process.cwd(), 'src/components/SiteFooter.vue'), 'utf8')

describe('accessibility tokens', () => {
  it('defines accessible neutral text colours for light and dark themes', () => {
    expect(css).toContain('--color-slate-400: #5b6b82;')
    expect(css).toContain('--color-slate-500: #4a596e;')
    expect(css).toContain('--color-slate-300: #526176;')
    expect(css).toContain('--color-slate-400: #a89ea6;')
    expect(css).toContain('--color-slate-500: #9c9299;')
    expect(css).not.toContain('color: #6e6470;')
  })

  it('disables smooth scrolling under reduced motion', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*html \{ scroll-behavior: auto; \}/)
  })

  it('keeps footer copy above AA contrast and makes the vocabulary pre focusable', () => {
    expect(footer).not.toContain('text-white/25')
    expect(footer).not.toContain('text-white/30')
    expect(footer).not.toContain('text-white/40')
    expect(footer).toContain('<pre tabindex="0"')
  })
})
