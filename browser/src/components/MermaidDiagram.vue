<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import { useTheme } from '../composables/useTheme'

const props = defineProps<{
  chart: string
  label?: string
}>()

const container = ref<HTMLDivElement>()
const rendered = ref(false)
const failed = ref(false)
const { isDark } = useTheme()

const svgCache = new Map<string, string>()
const MAX_CACHE_ENTRIES = 16
let renderSeq = 0

function cacheKey(): string {
  return `${isDark.value ? 'dark' : 'light'}:${props.chart}`
}

async function renderChart() {
  if (!container.value) return
  const key = cacheKey()
  const cached = svgCache.get(key)
  if (cached) {
    container.value.innerHTML = cached
    rendered.value = true
    return
  }
  rendered.value = false
  failed.value = false

  const { default: mermaid } = await import('mermaid')

  mermaid.initialize({
    startOnLoad: false,
    theme: isDark.value ? 'dark' : 'default',
    securityLevel: 'strict',
    flowchart: { useMaxWidth: true, htmlLabels: false },
    class: { useMaxWidth: true },
  })

  try {
    const id = `mermaid-${++renderSeq}`
    const { svg } = await mermaid.render(id, props.chart)
    if (svgCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = svgCache.keys().next().value
      if (oldest !== undefined) svgCache.delete(oldest)
    }
    svgCache.set(key, svg)
    if (container.value) {
      container.value.innerHTML = svg
    }
    rendered.value = true
  } catch (e) {
    failed.value = true
    console.error('Mermaid render error:', e)
  }
}

onMounted(async () => {
  await nextTick()
  await renderChart()
})

watch(isDark, async () => {
  await renderChart()
})
</script>

<template>
  <div class="mermaid-container w-full overflow-x-auto" role="img" :aria-label="label || 'Diagram'" :data-i18n-aria-label="label ? undefined : 'ui.diagram'">
    <div v-if="failed" class="flex items-center justify-center py-12" role="alert">
      <p class="text-sm text-rose-600 dark:text-rose-400" data-i18n="ui.diagram_render_error">{{ $t('ui.diagram_render_error') }}</p>
    </div>
    <div v-else-if="!rendered" class="flex items-center justify-center py-12">
      <div class="animate-pulse text-sm text-slate-400" data-i18n="ui.rendering_diagram">{{ $t('ui.rendering_diagram') }}</div>
    </div>
    <div ref="container" class="mermaid-output flex justify-center" v-show="rendered"></div>
  </div>
</template>

<style scoped>
.mermaid-output :deep(svg) {
  max-width: 100%;
  height: auto;
}
</style>
