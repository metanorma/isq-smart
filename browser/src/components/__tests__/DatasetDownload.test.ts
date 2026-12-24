import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DatasetDownload from '../DatasetDownload.vue'

describe('DatasetDownload', () => {
  it('links to the build-generated complete JSON-LD export', () => {
    const wrapper = mount(DatasetDownload)
    const link = wrapper.find('a[download="iso80000-all.jsonld"]')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toContain('/datasets/iso80000-all.jsonld')
    expect(wrapper.text()).toContain('JSON-LD')
  })

  it('links to the build-generated complete Turtle export', () => {
    const wrapper = mount(DatasetDownload)
    const link = wrapper.find('a[download="iso80000-all.ttl"]')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toContain('/datasets/iso80000-all.ttl')
    expect(wrapper.text()).toContain('RDF Turtle')
  })

  it('renders exactly two downloads without client-side data loading', () => {
    const wrapper = mount(DatasetDownload)
    expect(wrapper.findAll('a')).toHaveLength(2)
    expect(wrapper.findAll('button')).toHaveLength(0)
  })
})
