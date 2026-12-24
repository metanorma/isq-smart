import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

const counters = vi.hoisted(() => ({ created: 0, destroyed: 0 }))

vi.mock('chart.js', () => {
  class Chart {
    static register() {}
    constructor() { counters.created++ }
    destroy() { counters.destroyed++ }
  }
  return { Chart, registerables: [] }
})

import OntologyCharts from '../OntologyCharts.vue'
import { useTheme } from '../../composables/useTheme'

const props = {
  typeLabels: ['Class', 'Property'],
  typeCounts: [3, 2],
  typeColors: ['#3b82f6', '#22c55e'],
  ontoLabels: ['ISQ', 'SMART'],
  ontoCounts: [4, 1],
  ontoColors: ['#3b82f6', '#10b981'],
}

describe('OntologyCharts', () => {
  beforeEach(() => {
    counters.created = 0
    counters.destroyed = 0
  })

  it('renders accessible data tables and recreates charts on theme changes', async () => {
    const wrapper = mount(OntologyCharts, { props })
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.findAll('table.sr-only')).toHaveLength(2)
    expect(wrapper.text()).toContain('Class')
    expect(wrapper.text()).toContain('Property')
    expect(counters.created).toBe(2)

    useTheme().toggle()
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(counters.destroyed).toBeGreaterThanOrEqual(2)
    expect(counters.created).toBeGreaterThanOrEqual(4)
    wrapper.unmount()
  })
})
