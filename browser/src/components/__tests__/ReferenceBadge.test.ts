import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ReferenceBadge from '../ReferenceBadge.vue'
import { asset } from '../../lib/asset'

const stubs = { useToast: () => ({ show: () => {} }) }

describe('ReferenceBadge', () => {
  it('renders a working localized documentation link', () => {
    const wrapper = mount(ReferenceBadge, {
      props: { part: '4', edition: '2022', entryNum: '4-1' },
      global: { mocks: { $t: (key: string) => key }, stubs },
    })
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe(asset('/reference/urn-patterns'))
    expect(link.attributes('href')).toBeTruthy()
  })
})
