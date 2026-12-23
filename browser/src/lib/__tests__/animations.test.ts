import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { initScrollReveal } from '../animations'

describe('initScrollReveal', () => {
  let callback: IntersectionObserverCallback | undefined
  const observe = vi.fn()
  const unobserve = vi.fn()
  const disconnect = vi.fn()

  class FakeIntersectionObserver {
    root = null
    rootMargin = ''
    thresholds = []
    constructor(cb: IntersectionObserverCallback) {
      callback = cb
    }
    observe = observe
    unobserve = unobserve
    disconnect = disconnect
    takeRecords = () => []
  }

  beforeEach(() => {
    callback = undefined
    observe.mockClear()
    unobserve.mockClear()
    document.body.innerHTML = ''
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver as unknown as typeof IntersectionObserver)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('reveals intersecting scroll-reveal elements using the class the stylesheet targets', () => {
    document.body.innerHTML = '<div class="scroll-reveal"></div>'
    initScrollReveal()
    const el = document.body.firstElementChild as HTMLElement
    expect(observe).toHaveBeenCalledWith(el)

    callback?.(
      [{ isIntersecting: true, target: el } as unknown as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )

    expect(el.classList.contains('revealed')).toBe(true)
    expect(unobserve).toHaveBeenCalledWith(el)
  })

  it('stylesheet targets the same reveal class', () => {
    const css = readFileSync(resolve(__dirname, '../../styles/main.css'), 'utf8')
    expect(css).toContain('.reveal-ready .scroll-reveal.revealed')
  })
})
