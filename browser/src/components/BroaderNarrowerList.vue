<script setup lang="ts">
import { computed } from 'vue'
import { asset } from '../lib/asset'

interface LinkedNode {
  id: string
  label: string
  isKind: boolean
  href?: string
}

const props = defineProps<{
  broader?: LinkedNode[]
  narrower?: LinkedNode[]
}>()

const broader = computed<LinkedNode[]>(() => props.broader ?? [])
const narrower = computed<LinkedNode[]>(() => props.narrower ?? [])

function href(node: LinkedNode): string {
  if (node.href) return node.href
  if (node.id.startsWith('kind-')) return asset(`/kinds/${node.id.replace(/^kind-/, '')}`)
  return asset('/quantities')
}
</script>

<template>
  <div v-if="broader.length > 0 || narrower.length > 0" class="space-y-4">
    <div v-if="broader.length > 0">
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2" data-i18n="label.broader_concepts">{{ $t('label.broader_concepts') }}</h3>
      <div class="flex flex-wrap gap-1.5">
        <a
          v-for="b in broader"
          :key="b.id"
          :href="href(b)"
          class="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border transition-all"
          :class="b.isKind
            ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-100/60 dark:border-indigo-800/40 hover:border-indigo-300 dark:hover:border-indigo-700'
            : 'bg-slate-50 dark:bg-dark-800 text-slate-700 dark:text-slate-300 border-slate-200/60 dark:border-dark-600/60 hover:border-slate-300 dark:hover:border-dark-500'"
        >
          <span class="text-xs">{{ b.isKind ? '◇' : '↑' }}</span>
          {{ b.label }}
        </a>
      </div>
    </div>
    <div v-if="narrower.length > 0">
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2" data-i18n="label.narrower_concepts">{{ $t('label.narrower_concepts') }}</h3>
      <div class="flex flex-wrap gap-1.5">
        <a
          v-for="n in narrower"
          :key="n.id"
          :href="href(n)"
          class="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-slate-50 dark:bg-dark-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-dark-600/60 hover:border-slate-300 dark:hover:border-dark-500 transition-all"
        >
          <span class="text-xs">↓</span>
          {{ n.label }}
        </a>
      </div>
    </div>
  </div>
</template>
