<script setup lang="ts">
import { asset } from '../lib/asset'
import { getRequestLocale } from '../i18n/locale'
import { ref, computed, onMounted } from 'vue'
import { partUrl, entryUrl, getPartMeta } from '../data/PartRegistry'
import { units as allUnits } from '../data/generated/unitsdb'
import { symbolCache as fullSymbolCache } from '../data/generated/symbol-cache'
import { pickMathExpressions } from '../data/mathCache'
import { useLocalFilter } from '../composables/useLocalFilter'
import MathRenderer from './MathRenderer.vue'

interface SampleQuantity {
  id: string
  num: string
  name: string
  nameFr?: string
  part: string
}

interface Unit {
  slug: string
  name: string
  nameFr?: string
  symbols: string[]
  quantityCount: number
  parts: string[]
  sampleQuantities: SampleQuantity[]
}

const props = defineProps<{
  units?: Unit[]
  initialQuery?: string
  symbolCache?: Record<string, string>
}>()

const resolvedUnits = computed<Unit[]>(() => props.units ?? (allUnits as unknown as Unit[]))

const resolvedSymbolCache = computed<Record<string, string>>(() => {
  if (props.symbolCache) return props.symbolCache
  return pickMathExpressions(fullSymbolCache, resolvedUnits.value.flatMap(unit => unit.symbols))
})

const locale = getRequestLocale()
const unitName = (unit: Unit) => locale === 'fr' ? (unit.nameFr || unit.name) : unit.name
const quantityName = (q: SampleQuantity) => locale === 'fr' ? (q.nameFr || q.name) : q.name

const { searchQuery, filtered } = useLocalFilter(
  resolvedUnits,
  ['name', 'nameFr', 'symbols', 'slug'],
)
searchQuery.value = props.initialQuery ?? ''

onMounted(() => {
  const q = new URLSearchParams(window.location.search).get('q')
  if (q) searchQuery.value = q
})

const groupByPart = ref(false)

interface PartGroup {
  partKey: string
  meta: ReturnType<typeof getPartMeta>
  units: Unit[]
}

const partGroups = computed<PartGroup[]>(() => {
  if (!groupByPart.value) return []
  const map = new Map<string, Unit[]>()
  for (const u of filtered.value) {
    const pk = u.parts[0]
    if (!map.has(pk)) map.set(pk, [])
    map.get(pk)!.push(u)
  }
  const groups: PartGroup[] = []
  for (const [pk, us] of map) {
    const meta = getPartMeta(pk, locale)
    if (meta) groups.push({ partKey: pk, meta, units: us })
  }
  return groups.sort((a, b) => {
    const an = Number(a.partKey) || 999
    const bn = Number(b.partKey) || 999
    return an - bn
  })
})
</script>

<template>
  <div>
    <!-- Search bar -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 relative z-20 mb-6">
      <div class="flex flex-wrap items-center gap-3">
        <div class="relative flex-1 min-w-[200px] max-w-sm">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input v-model="searchQuery" type="text" :aria-label="$t('ui.search_units')" data-i18n-aria-label="ui.search_units" autocomplete="off" spellcheck="false" :placeholder="$t('ui.search_by_name_symbol')" data-i18n-placeholder="ui.search_by_name_symbol" class="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-dark-600 bg-white dark:bg-dark-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all shadow-sm" />
        </div>
        <button
          @click="groupByPart = !groupByPart"
          class="flex items-center gap-1.5 px-3 py-2.5 text-sm rounded-xl border transition-all"
          :class="groupByPart ? 'border-teal-300 dark:border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400' : 'border-slate-200 dark:border-dark-600 bg-white dark:bg-dark-800 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-dark-500'"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/></svg>
          <span class="hidden sm:inline" data-i18n="ui.group_by_part">{{ $t('ui.group_by_part') }}</span>
        </button>
      </div>
    </section>

    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="mb-4 text-xs text-slate-400 dark:text-slate-500 tabular-nums">{{ filtered.length }} <span data-i18n="ui.units_lower">{{ $t('ui.units_lower') }}</span></div>

      <div v-if="filtered.length === 0" class="py-16 text-center">
        <div class="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-dark-800 flex items-center justify-center mx-auto mb-4">
          <svg class="w-6 h-6 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        </div>
        <p class="text-slate-500 dark:text-slate-400 text-sm font-medium" data-i18n="ui.no_units_match">{{ $t('ui.no_units_match') }}</p>
      </div>

      <!-- Grouped view -->
      <template v-if="groupByPart && partGroups.length">
        <div v-for="group in partGroups" :key="group.partKey" class="mb-8">
          <div class="flex items-center gap-3 mb-3">
            <a :href="partUrl(group.partKey)" class="flex items-center gap-2 group">
              <span class="text-base">{{ group.meta?.icon ?? '📐' }}</span>
              <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors heading-serif">Part {{ group.partKey }}: {{ group.meta?.title }}</h3>
            </a>
            <span class="text-xs text-slate-400 dark:text-slate-500 tabular-nums">{{ group.units.length }} <span data-i18n="ui.units_lower">{{ $t('ui.units_lower') }}</span></span>
            <div class="flex-1 h-px bg-slate-200/60 dark:bg-dark-700/60" />
          </div>
          <div class="grid gap-2">
            <a
              v-for="unit in group.units"
              :key="unit.slug"
              :href="asset(`/units/${unit.slug}`)"
              class="group block px-5 py-3 rounded-xl bg-white dark:bg-dark-900 border border-slate-200/70 dark:border-dark-600/60 hover:border-slate-300 dark:hover:border-dark-500 hover:shadow-sm transition-all"
            >
              <div class="flex items-start gap-4">
                <div class="flex-shrink-0 w-24 text-center pt-0.5">
                  <span class="font-mono text-base font-medium text-teal-700 dark:text-teal-400 bg-teal-50/60 dark:bg-teal-950/40 px-2.5 py-1 rounded-lg inline-flex items-center justify-center"><MathRenderer v-if="resolvedSymbolCache[unit.symbols[0]]" :expression="unit.symbols[0]" :cache="resolvedSymbolCache" /><template v-else>{{ unit.symbols[0] || '—' }}</template></span>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-slate-800 dark:text-slate-200 text-sm">{{ unitName(unit) }}</span>
                    <span v-if="unit.symbols.length > 1" class="text-xs text-slate-400 dark:text-slate-500 font-mono inline-flex items-center gap-1"><template v-for="(s, si) in unit.symbols.slice(1)" :key="si"><MathRenderer v-if="resolvedSymbolCache[s]" :expression="s" :cache="resolvedSymbolCache" /><template v-else>{{ s }}</template><span v-if="si < unit.symbols.length - 2" class="text-slate-300">, </span></template></span>
                  </div>
                  <div class="mt-1 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
                    <span>{{ unit.quantityCount }} <span data-i18n="ui.quantities_lower">{{ $t('ui.quantities_lower') }}</span></span>
                    <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                    <span><span data-i18n="ui.parts_label">{{ $t('ui.parts_label') }}</span> {{ unit.parts.join(', ') }}</span>
                  </div>
                  <div v-if="unit.sampleQuantities.length" class="mt-1.5 flex flex-wrap gap-1.5">
                    <a
                      v-for="sq in unit.sampleQuantities"
                      :key="sq.num"
                      :href="entryUrl(sq.part, sq.id)"
                      class="text-xs font-medium text-brand-600 dark:text-brand-400 bg-brand-50/60 dark:bg-brand-950/40 hover:bg-brand-100 dark:hover:bg-brand-950/60 px-1.5 py-0.5 rounded transition-colors"
                    >{{ quantityName(sq) }}</a>
                  </div>
                </div>
              </div>
            </a>
          </div>
        </div>
      </template>

      <!-- Flat list view -->
      <div v-else class="grid gap-2">
        <a
          v-for="unit in filtered"
          :key="unit.slug"
          :href="asset(`/units/${unit.slug}`)"
          class="group block px-5 py-3.5 rounded-xl bg-white dark:bg-dark-900 border border-slate-200/70 dark:border-dark-600/60 hover:border-slate-300 dark:hover:border-dark-500 hover:shadow-sm transition-all"
        >
          <div class="flex items-start gap-4">
            <div class="flex-shrink-0 w-24 text-center pt-0.5">
              <span class="font-mono text-base font-medium text-teal-700 dark:text-teal-400 bg-teal-50/60 dark:bg-teal-950/40 px-2.5 py-1 rounded-lg inline-flex items-center justify-center"><MathRenderer v-if="resolvedSymbolCache[unit.symbols[0]]" :expression="unit.symbols[0]" :cache="resolvedSymbolCache" /><template v-else>{{ unit.symbols[0] || '—' }}</template></span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-slate-800 dark:text-slate-200 text-sm">{{ unitName(unit) }}</span>
                <span v-if="unit.symbols.length > 1" class="text-xs text-slate-400 dark:text-slate-500 inline-flex items-center gap-1"><template v-for="(s, si) in unit.symbols.slice(1)" :key="si"><MathRenderer v-if="resolvedSymbolCache[s]" :expression="s" :cache="resolvedSymbolCache" /><template v-else>{{ s }}</template><span v-if="si < unit.symbols.length - 2" class="text-slate-300">, </span></template></span>
              </div>
              <div class="mt-1 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
                <span>{{ unit.quantityCount }} {{ $t('ui.quantities_lower') }}</span>
                <span class="text-slate-300 dark:text-slate-600">&middot;</span>
                <span>{{ $t('ui.parts_label') }} {{ unit.parts.join(', ') }}</span>
              </div>
              <div v-if="unit.sampleQuantities.length" class="mt-1.5 flex flex-wrap gap-1.5">
                <a
                  v-for="sq in unit.sampleQuantities"
                  :key="sq.num"
                  :href="entryUrl(sq.part, sq.id)"
                  class="text-xs font-medium text-brand-600 dark:text-brand-400 bg-brand-50/60 dark:bg-brand-950/40 hover:bg-brand-100 dark:hover:bg-brand-950/60 px-1.5 py-0.5 rounded transition-colors"
                >{{ quantityName(sq) }}</a>
              </div>
            </div>
          </div>
        </a>
      </div>
    </section>
  </div>
</template>
