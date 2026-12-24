import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

const render = vi.fn(async (id: string, chart: string) => ({ svg: `<svg data-id="${id}" data-chart="${chart}"></svg>` }))
vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render,
  },
}))

import MermaidDiagram from '../MermaidDiagram.vue'

describe('MermaidDiagram', () => {
  it('renders accessible diagram container and async SVG output', async () => {
    const wrapper = mount(MermaidDiagram, { props: { chart: 'classDiagram', label: 'Class diagram' } })
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(wrapper.attributes('role')).toBe('img')
    expect(wrapper.attributes('aria-label')).toBe('Class diagram')
    expect(wrapper.find('.mermaid-output svg').exists()).toBe(true)
    expect(render).toHaveBeenCalled()
  })

  it('uses generic translated label when none supplied', () => {
    const wrapper = mount(MermaidDiagram, { props: { chart: 'classDiagram' } })
    expect(wrapper.attributes('data-i18n-aria-label')).toBe('ui.diagram')
  })

  it('shows an error fallback when Mermaid rendering fails', async () => {
    render.mockRejectedValueOnce(new Error('bad chart'))
    const wrapper = mount(MermaidDiagram, { props: { chart: 'broken' } })
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Could not render this diagram.')
  })
})
