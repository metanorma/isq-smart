import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import ClassTreeNode from '../ClassTreeNode.vue'

const allClasses = [
  { qname: 'isq:Quantity', slug: 'isq-Quantity', label: 'Quantity', ontology: 'isq', type: 'class', description: 'Root class' },
  { qname: 'isq:BaseQuantity', slug: 'isq-BaseQuantity', label: 'Base Quantity', ontology: 'isq', type: 'class', parent: 'isq:Quantity' },
]

describe('ClassTreeNode', () => {
  it('exposes expandable nodes as buttons with aria-expanded and keyboard activation', async () => {
    const wrapper = mount(ClassTreeNode, {
      props: { entity: allClasses[0]!, depth: 0, allClasses },
      global: { mocks: { $t: (key: string) => key } },
    })
    const toggle = wrapper.find('button')
    expect(toggle.exists()).toBe(true)
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.attributes('aria-label')).toContain('ui.expand_node')

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.text()).toContain('Base Quantity')
    expect(wrapper.html()).not.toContain('cursor-pointer')
  })

  it('expands all nodes when the class tree event is dispatched on window', async () => {
    const wrapper = mount(ClassTreeNode, {
      props: { entity: allClasses[0]!, depth: 0, allClasses },
      global: { mocks: { $t: (key: string) => key } },
    })
    window.dispatchEvent(new Event('class-tree:expand-all'))
    await nextTick()
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true')
  })
})
