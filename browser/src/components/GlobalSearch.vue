<script setup lang="ts">
import { watch, nextTick, ref, onMounted, onUnmounted } from 'vue'
import { searchOpen, searchQuery, searchDomain, searchResults, searchLoading, performSearch, closeSearch, openSearch } from '../composables/useSearch'
import type { CombinedSearchResult } from '../composables/useSearch'
import { getPageLang } from '../i18n/client'
import { entryUrl } from '../data/PartRegistry'
import { asset } from '../lib/asset'
import { highlightText } from '../lib/text'

const input = ref<HTMLInputElement>()

const domainOpts: { key: 'all' | 'quantities' | 'math' | 'ontology'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'quantities', label: 'Quantities' },
  { key: 'math', label: 'Math' },
  { key: 'ontology', label: 'Ontology' },
]
const activeIndex = ref(-1)
let searchTimer: ReturnType<typeof setTimeout> | undefined

type SearchWindow = Window & { __isqSearchPending?: boolean }

function onOpenEvent() {
  ;(window as SearchWindow).__isqSearchPending = false
  openSearch()
}
onMounted(() => {
  window.addEventListener('open-search', onOpenEvent)
  if ((window as SearchWindow).__isqSearchPending) {
    ;(window as SearchWindow).__isqSearchPending = false
    openSearch()
  }
})
onUnmounted(() => {
  window.removeEventListener('open-search', onOpenEvent)
  if (searchTimer) clearTimeout(searchTimer)
})

watch(searchOpen, async (v) => {
  if (searchTimer) clearTimeout(searchTimer)
  if (v) {
    activeIndex.value = -1
    searchDomain.value = 'all'
    await nextTick()
    input.value?.focus()
  }
})

watch(searchQuery, (q) => {
  activeIndex.value = -1
  if (searchTimer) clearTimeout(searchTimer)
  if (!q.trim()) {
    performSearch('')
    return
  }
  searchTimer = setTimeout(() => performSearch(q), 120)
})

function resultHref(r: CombinedSearchResult): string {
  return r.kind === 'ontology' ? asset(`/ontology/${r.slug}`) : entryUrl(r.partKey, r.id)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') { closeSearch(); return }
  if (e.key === 'Tab') {
    const modal = input.value?.closest('.search-modal')
    if (!modal) return
    const focusables = modal.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')
    if (focusables.length === 0) return
    const first = focusables[0]!
    const last = focusables[focusables.length - 1]!
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    return
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = Math.min(activeIndex.value + 1, searchResults.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value = Math.max(activeIndex.value - 1, -1)
  } else if (e.key === 'Enter' && searchResults.value.length > 0) {
    const target = searchResults.value[activeIndex.value >= 0 ? activeIndex.value : 0]
    if (!target) return
    e.preventDefault()
    window.location.href = resultHref(target)
    closeSearch()
  }
}

function openResult(r: CombinedSearchResult) {
  closeSearch()
  window.location.href = resultHref(r)
}


function highlight(text: string, query: string): string {
  return highlightText(text, query)
}

function getEntryName(r: CombinedSearchResult): string {
  if (r.kind === 'ontology') return r.label
  if (getPageLang() === 'fr') return r.frenchName || r.name || r.num
  return r.name || r.num
}
</script>

<template>
  <Teleport to="body">
    <div v-if="searchOpen" class="search-overlay fixed inset-0 z-50" @keydown="onKey" @click.self="closeSearch">
      <div class="absolute inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-md" @click="closeSearch" />

      <div class="search-modal relative max-w-2xl mx-auto bg-white dark:bg-dark-900 rounded-2xl shadow-2xl shadow-brand-950/20 overflow-hidden border border-slate-200/50 dark:border-dark-600/50 sm:mt-[10vh] sm:mx-4 fixed sm:relative inset-0 sm:inset-auto rounded-none sm:rounded-2xl" role="dialog" aria-modal="true" :aria-label="$t('action.search_short')" data-i18n-aria-label="action.search_short">
        <div class="flex items-center gap-3 px-5 py-4 border-b border-slate-100 dark:border-dark-600">
          <svg class="w-5 h-5 text-brand-400 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input ref="input" v-model="searchQuery" type="text" role="combobox" :aria-expanded="searchOpen" aria-haspopup="listbox" aria-autocomplete="list" aria-controls="search-listbox" :aria-activedescendant="activeIndex >= 0 ? 'search-opt-' + activeIndex : undefined" :aria-label="$t('action.search_short')" data-i18n-aria-label="action.search_short" data-i18n-placeholder="action.search_placeholder" :placeholder="$t('action.search_placeholder')" autocomplete="off" autocapitalize="off" spellcheck="false" class="flex-1 text-sm bg-transparent outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 text-slate-800 dark:text-slate-200" />
          <kbd class="text-xs bg-slate-100 dark:bg-dark-800 px-1.5 py-0.5 rounded-md text-slate-400 dark:text-slate-500 font-mono border border-slate-200 dark:border-dark-600 flex-shrink-0 hidden sm:inline">ESC</kbd>
          <button @click="closeSearch" :aria-label="$t('action.search_close')" data-i18n-aria-label="action.search_close" class="sm:hidden p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="sm:max-h-[60vh] max-h-[calc(100vh-80px)] overflow-y-auto search-results-scroll">
          <!-- Domain filter tabs -->
          <div class="flex items-center gap-1 px-5 py-2 border-b border-slate-100 dark:border-dark-600 bg-slate-50/50 dark:bg-dark-800/50">
            <button
              v-for="d in domainOpts"
              :key="d.key"
              @click="searchDomain = d.key; performSearch(searchQuery)"
              :aria-pressed="searchDomain === d.key"
              :data-i18n="'action.search_domain_' + d.key"
              :class="['px-3 py-1 rounded-lg text-xs font-medium transition-all duration-200', searchDomain === d.key ? 'bg-white dark:bg-dark-700 text-slate-800 dark:text-slate-200 shadow-sm border border-slate-200/80 dark:border-dark-500' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300']"
            >{{ $t('action.search_domain_' + d.key) }}</button>
          </div>
          <div v-if="searchQuery && searchLoading && searchResults.length === 0" role="status" aria-busy="true" class="px-5 py-12 text-center text-slate-400 dark:text-slate-500 text-sm">
            <svg class="w-5 h-5 mx-auto mb-2 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24" aria-hidden="true"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
            <p data-i18n="action.search_loading">{{ $t('action.search_loading') }}</p>
          </div>
          <div v-if="searchQuery && !searchLoading && searchResults.length === 0" role="status" class="px-5 py-12 text-center text-slate-400 dark:text-slate-500 text-sm">
            <p><span data-i18n="action.search_no_results">{{ $t('action.search_no_results') }}</span> {{ $t('action.search_for') }} “{{ searchQuery }}”</p>
            <p class="mt-1 text-xs text-slate-300 dark:text-slate-600" data-i18n="action.search_try">{{ $t('action.search_try') }}</p>
          </div>
          <div v-if="!searchQuery" class="px-5 py-8 text-center text-slate-400 dark:text-slate-500 text-sm">
            <div class="hidden sm:flex items-center justify-center gap-4 text-xs">
              <span class="flex items-center gap-1"><kbd class="bg-slate-100 dark:bg-dark-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-mono border border-slate-200 dark:border-dark-600">↑↓</kbd> <span data-i18n="action.search_navigate">{{ $t('action.search_navigate') }}</span></span>
              <span class="flex items-center gap-1"><kbd class="bg-slate-100 dark:bg-dark-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-mono border border-slate-200 dark:border-dark-600">↵</kbd> <span data-i18n="action.search_open">{{ $t('action.search_open') }}</span></span>
              <span class="flex items-center gap-1"><kbd class="bg-slate-100 dark:bg-dark-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-mono border border-slate-200 dark:border-dark-600">esc</kbd> <span data-i18n="action.search_close">{{ $t('action.search_close') }}</span></span>
            </div>
            <p class="sm:hidden text-xs" data-i18n="action.search_type_hint">{{ $t('action.search_type_hint') }}</p>
          </div>
          <div id="search-listbox" role="listbox" :aria-label="$t('ui.search_results')" data-i18n-aria-label="ui.search_results">
            <div v-for="(r, idx) in searchResults" :key="r.kind === 'ontology' ? r.slug : r.id" class="entry-link" :class="{ 'bg-brand-50/70 dark:bg-brand-950/30': idx === activeIndex }">
            <div tabindex="-1" role="option" :id="'search-opt-' + idx" :aria-selected="idx === activeIndex ? 'true' : 'false'" @click="openResult(r)" @mousedown.prevent class="flex items-start gap-3.5 px-5 py-3.5 transition-colors cursor-pointer">
              <span v-if="r.kind === 'ontology'" class="flex-shrink-0 mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-mono font-semibold border transition-colors" :class="idx === activeIndex ? 'bg-brand-600 text-white border-brand-500' : 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-400 border-cyan-100 dark:border-cyan-800'">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h10M7 19h10M5 7v10M19 7v10"/></svg>
              </span>
              <span v-else class="flex-shrink-0 mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-mono font-semibold border transition-colors" :class="idx === activeIndex ? 'bg-brand-600 text-white border-brand-500' : r.partDomain === 'math' ? 'bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-400 border-violet-100 dark:border-violet-800' : 'bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-400 border-brand-100 dark:border-brand-800'">{{ r.partKey }}</span>
              <div class="min-w-0 flex-1">
                <div class="text-sm font-medium text-slate-800 dark:text-slate-200 truncate" :class="{ 'text-brand-700 dark:text-brand-400': idx === activeIndex }" v-html="highlight(getEntryName(r), searchQuery)" />
                <div v-if="r.kind === 'ontology'" class="text-xs text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span class="font-mono text-cyan-600 dark:text-cyan-400 font-medium" v-html="highlight(r.qname, searchQuery)" />
                  <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                  <span class="text-xs font-semibold uppercase tracking-wider text-cyan-500 dark:text-cyan-400">{{ $t('nav_item.ontology') }}</span>
                  <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                  <span>{{ r.type }}</span>
                  <span v-if="r.description" class="truncate max-w-[24rem] text-slate-300 dark:text-slate-600">{{ r.description }}</span>
                </div>
                <div v-else class="text-xs text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span class="font-mono text-brand-600 dark:text-brand-400 font-medium" v-html="highlight(r.num, searchQuery)" />
                  <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                  <span class="text-xs font-semibold uppercase tracking-wider" :class="r.partDomain === 'math' ? 'text-violet-500 dark:text-violet-400' : 'text-brand-500 dark:text-brand-400'">{{ r.partDomain }}</span>
                  <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                  <span>{{ r.partTitle }}</span>
                  <template v-if="r.matchField">
                    <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                    <span class="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-1.5 py-0.5 rounded border border-amber-200/60 dark:border-amber-700/40"><span data-i18n="action.search_match_in">{{ $t('action.search_match_in') }}</span> {{ $t('action.match_' + r.matchField) }}</span>
                  </template>
                </div>
              </div>
            </div>
          </div>
          </div>
          <p class="sr-only" aria-live="polite" role="status">{{ searchResults.length }} {{ searchResults.length === 1 ? $t('ui.result') : $t('ui.results') }}</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>
