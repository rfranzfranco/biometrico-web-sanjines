<script setup>
// Envoltorio modular de Chart.js v4 reactivo a Modo Claro/Oscuro, con degradación segura en JSDOM (test).
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import {
  Chart,
  DoughnutController,
  BarController,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { useTheme } from '../composables/useTheme'

Chart.register(
  DoughnutController,
  BarController,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
)

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

const props = defineProps({
  type: {
    type: String,
    required: true,
    validator: (v) => v === 'doughnut' || v === 'bar',
  },
  data: {
    type: Object,
    required: true,
  },
  options: {
    type: Object,
    default: () => ({}),
  },
  height: {
    type: Number,
    default: 240,
  },
  ariaLabel: {
    type: String,
    default: 'Gráfico estadístico de asistencia',
  },
  textoCentro: {
    type: String,
    default: '',
  },
  subtituloCentro: {
    type: String,
    default: '',
  },
})

const canvasRef = ref(null)
const { isDark } = useTheme()
let chartInstance = null

function construirOpciones() {
  const oscuro = isDark.value
  const colorTexto = oscuro ? '#cbd5e1' : '#475569'
  const colorGrilla = oscuro ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)'
  const colorBordeTooltip = oscuro ? '#334155' : '#e2e8f0'

  const base = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 250 },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: colorTexto,
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          boxHeight: 8,
          padding: 14,
          font: { size: 12, weight: '600' },
        },
      },
      tooltip: {
        backgroundColor: oscuro ? '#0f172a' : '#1e293b',
        titleColor: '#f8fafc',
        bodyColor: '#e2e8f0',
        borderColor: colorBordeTooltip,
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
      },
    },
  }

  if (props.type === 'doughnut') {
    base.cutout = '68%'
  } else if (props.type === 'bar') {
    base.scales = {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { color: colorTexto, font: { size: 12, weight: '600' } },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: colorGrilla },
        border: { display: false },
        ticks: {
          color: colorTexto,
          precision: 0,
          font: { size: 11 },
        },
      },
    }
  }

  return {
    ...base,
    ...props.options,
    plugins: {
      ...base.plugins,
      ...props.options?.plugins,
    },
  }
}

function renderizarGrafico() {
  if (ES_ENTORNO_TEST) return
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return

  if (chartInstance) {
    chartInstance.destroy()
    chartInstance = null
  }

  const datasetsClonados = (props.data?.datasets || []).map((ds) => ({
    ...ds,
    borderColor:
      props.type === 'doughnut' ? (isDark.value ? '#1e293b' : '#ffffff') : ds.borderColor,
    borderWidth: props.type === 'doughnut' ? 2 : (ds.borderWidth ?? 0),
  }))

  chartInstance = new Chart(ctx, {
    type: props.type,
    data: {
      labels: [...(props.data?.labels || [])],
      datasets: datasetsClonados,
    },
    options: construirOpciones(),
  })
}

onMounted(async () => {
  await nextTick()
  renderizarGrafico()
})

watch(
  () => [props.data, props.type, props.options, isDark.value],
  async () => {
    await nextTick()
    renderizarGrafico()
  },
  { deep: true },
)

onBeforeUnmount(() => {
  if (chartInstance) {
    chartInstance.destroy()
    chartInstance = null
  }
})
</script>

<template>
  <div
    class="position-relative w-100"
    :style="{ height: `${height}px` }"
    role="img"
    :aria-label="ariaLabel"
  >
    <canvas ref="canvasRef"></canvas>
    <div
      v-if="type === 'doughnut' && textoCentro"
      class="position-absolute top-50 start-50 translate-middle text-center pe-none"
      style="margin-top: -16px"
    >
      <span class="d-block fs-4 fw-extrabold text-body lh-1 font-monospace">{{ textoCentro }}</span>
      <small v-if="subtituloCentro" class="d-block text-secondary mt-1" style="font-size: 0.7rem">
        {{ subtituloCentro }}
      </small>
    </div>
  </div>
</template>
