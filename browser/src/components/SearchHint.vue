<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const visible = ref(false)

function hide() {
  if (visible.value) {
    visible.value = false
    localStorage.setItem('search-hint-seen', '1')
  }
}

function onOpenSearch() {
  hide()
}

onMounted(() => {
  window.addEventListener('open-search', onOpenSearch)
  if (localStorage.getItem('search-hint-seen')) return
  const timer = setTimeout(() => { visible.value = true }, 2000)
  setTimeout(() => {
    clearTimeout(timer)
    hide()
  }, 6000)
})

onUnmounted(() => window.removeEventListener('open-search', onOpenSearch))
</script>

<template>
  <transition
    enter-active-class="transition-all duration-300 ease-out"
    leave-active-class="transition-all duration-200 ease-in"
    enter-from-class="opacity-0 translate-y-3"
    leave-to-class="opacity-0 translate-y-3"
  >
    <div v-if="visible" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <div class="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm shadow-xl shadow-slate-900/25">
        <span data-i18n="action.search_hint_press">{{ $t('action.search_hint_press') }}</span>
        <kbd class="bg-white/15 px-2 py-0.5 rounded-md font-mono text-xs font-semibold mx-0.5">/</kbd>
        <span data-i18n="action.search_hint_suffix">{{ $t('action.search_hint_suffix') }}</span>
      </div>
    </div>
  </transition>
</template>
