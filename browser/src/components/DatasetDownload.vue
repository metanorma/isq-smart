<script setup lang="ts">
import { asset } from '../lib/asset'
</script>

<template>
  <div class="grid sm:grid-cols-2 gap-4">
    <a
      :href="asset('/datasets/iso80000-all.jsonld')"
      download="iso80000-all.jsonld"
      class="group flex items-start gap-4 p-5 rounded-xl bg-white dark:bg-dark-800 border border-slate-200/60 dark:border-dark-600/60 hover:border-brand-200 dark:hover:border-brand-700 hover:shadow-sm transition-all text-left"
    >
      <div class="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-600 flex-shrink-0">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
      </div>
      <div>
        <div class="font-semibold text-slate-900 dark:text-slate-100 text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">JSON-LD</div>
        <div class="text-xs text-slate-400 dark:text-slate-500 mt-1" data-i18n="ui.complete_jsonld">{{ $t('ui.complete_jsonld') }}</div>
      </div>
    </a>
    <a
      :href="asset('/datasets/iso80000-all.ttl')"
      download="iso80000-all.ttl"
      class="group flex items-start gap-4 p-5 rounded-xl bg-white dark:bg-dark-800 border border-slate-200/60 dark:border-dark-600/60 hover:border-brand-200 dark:hover:border-brand-700 hover:shadow-sm transition-all text-left"
    >
      <div class="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center text-blue-600 flex-shrink-0">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
      </div>
      <div>
        <div class="font-semibold text-slate-900 dark:text-slate-100 text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">RDF Turtle</div>
        <div class="text-xs text-slate-400 dark:text-slate-500 mt-1" data-i18n="ui.complete_turtle">{{ $t('ui.complete_turtle') }}</div>
      </div>
    </a>
  </div>
</template>
