import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import GlobalSearch from '../GlobalSearch.vue'
import {
  closeSearch, searchDomain, searchLoading, searchOpen, searchQuery, searchResults,
} from '../../composables/useSearch'

afterEach(() => {
  closeSearch()
  searchQuery.value = ''
  searchDomain.value = 'all'
  searchLoading.value = false
  searchResults.value = []
  document.body.innerHTML = ''
})

describe('GlobalSearch', () => {
  it('renders a valid combobox/listbox pattern without nested interactive options', async () => {
    searchOpen.value = true
    searchQuery.value = 'mass'
    searchResults.value = [{
      kind: 'entry',
      id: 't4-1',
      num: '4-1',
      name: 'mass',
      frenchName: 'masse',
      symbols: ['m'],
      unitSymbols: ['kg'],
      partKey: '4',
      partTitle: 'Mechanics',
      partDomain: 'quantities',
      matchField: 'name',
    }]
    const wrapper = mount(GlobalSearch, { attachTo: document.body })
    await nextTick()

    const input = document.body.querySelector<HTMLInputElement>('[role="combobox"]')
    expect(input?.getAttribute('aria-haspopup')).toBe('listbox')
    expect(input?.getAttribute('aria-expanded')).toBe('true')
    const listbox = document.body.querySelector('[role="listbox"]')
    expect(listbox).toBeTruthy()
    const option = listbox!.querySelector('[role="option"]')
    expect(option).toBeTruthy()
    expect(option!.querySelector('a')).toBeNull()
    expect(document.body.querySelector('a[role="option"]')).toBeNull()
    expect(option!.getAttribute('id')).toBe('search-opt-0')
    wrapper.unmount()
  })
})
