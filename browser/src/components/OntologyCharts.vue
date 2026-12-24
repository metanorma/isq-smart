<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, shallowRef, watch } from 'vue'
import { useTheme } from '../composables/useTheme'

const props = defineProps<{
  typeLabels: string[]
  typeCounts: number[]
  typeColors: string[]
  ontoLabels: string[]
  ontoCounts: number[]
  ontoColors: string[]
}>()

const typeCanvas = ref<HTMLCanvasElement>()
const ontoCanvas = ref<HTMLCanvasElement>()
const charts = shallowRef<{ destroy?: () => void }[]>([])
const { isDark } = useTheme()

let chartModule: typeof import('chart.js') | null = null
let registered = false

function destroyCharts() {
  for (const chart of charts.value) chart.destroy?.()
  charts.value = []
}

async function renderCharts() {
  if (!typeCanvas.value || !ontoCanvas.value) return
  const mod = chartModule ?? (chartModule = await import('chart.js'))
  if (!registered) {
    mod.Chart.register(...mod.registerables)
    registered = true
  }
  destroyCharts()
  const dark = isDark.value
  const tickColor = dark ? '#a89ea6' : '#64748b'
  const typeChart = new mod.Chart(typeCanvas.value, {
    type: 'bar',
    data: {
      labels: props.typeLabels,
      datasets: [{
        data: props.typeCounts,
        backgroundColor: props.typeColors.map(c => c + (dark ? '66' : '33')),
        borderColor: props.typeColors.map(c => dark ? c + 'cc' : c),
        borderWidth: 1.5,
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 5, color: tickColor } },
        x: { ticks: { font: { size: 10 }, color: tickColor } },
      },
    },
  })
  const ontoChart = new mod.Chart(ontoCanvas.value, {
    type: 'doughnut',
    data: {
      labels: props.ontoLabels,
      datasets: [{
        data: props.ontoCounts,
        backgroundColor: props.ontoColors.map(c => c + (dark ? 'bb' : '99')),
        borderColor: dark ? '#1e0f18' : '#fff',
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 16, color: dark ? '#a89ea6' : '#374151' } },
      },
    },
  })
  charts.value = [typeChart, ontoChart]
}

onMounted(renderCharts)
watch(isDark, renderCharts)
onBeforeUnmount(destroyCharts)
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-2">
    <div class="rounded-2xl border border-slate-200/80 dark:border-dark-600/80 bg-white dark:bg-dark-800 p-6">
      <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4" data-i18n="ui.entity_distribution">{{ $t('ui.entity_distribution') }}</h3>
      <div class="h-64" role="img" :aria-label="$t('ui.entity_distribution')">
        <canvas ref="typeCanvas" aria-hidden="true"></canvas>
      </div>
      <table class="sr-only">
        <caption>{{ $t('ui.entity_distribution') }}</caption>
        <thead>
          <tr><th scope="col">{{ $t('ui.class') }}</th><th scope="col">{{ $t('ui.value') }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(label, i) in typeLabels" :key="label">
            <th scope="row">{{ label }}</th>
            <td>{{ typeCounts[i] }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="rounded-2xl border border-slate-200/80 dark:border-dark-600/80 bg-white dark:bg-dark-800 p-6">
      <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4" data-i18n="ui.ontology_breakdown">{{ $t('ui.ontology_breakdown') }}</h3>
      <div class="h-56" role="img" :aria-label="$t('ui.ontology_breakdown')">
        <canvas ref="ontoCanvas" aria-hidden="true"></canvas>
      </div>
      <table class="sr-only">
        <caption>{{ $t('ui.ontology_breakdown') }}</caption>
        <thead>
          <tr><th scope="col">{{ $t('ui.ontology') }}</th><th scope="col">{{ $t('ui.value') }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(label, i) in ontoLabels" :key="label">
            <th scope="row">{{ label }}</th>
            <td>{{ ontoCounts[i] }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
