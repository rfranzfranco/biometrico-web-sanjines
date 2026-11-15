<script setup>
import { markRaw } from 'vue'
import { useToast } from '../composables/useToast'
import {
  CircleCheckIcon,
  TriangleAlertIcon,
  InfoIcon,
} from './animate-ui/icons'

const { toasts, cerrarToast } = useToast()

function obtenerClaseToast(tipo) {
  if (tipo === 'error' || tipo === 'danger') return 'text-bg-danger'
  if (tipo === 'warning') return 'text-bg-warning'
  if (tipo === 'info') return 'text-bg-primary'
  return 'text-bg-success'
}

function obtenerIconoToast(tipo) {
  if (tipo === 'error' || tipo === 'danger' || tipo === 'warning') return markRaw(TriangleAlertIcon)
  if (tipo === 'info') return markRaw(InfoIcon)
  return markRaw(CircleCheckIcon)
}
</script>

<template>
  <div
    class="toast-container position-fixed bottom-0 end-0 p-3 no-print"
    style="z-index: 1090"
    aria-live="polite"
    aria-atomic="true"
  >
    <div
      v-for="item in toasts"
      :key="item.id"
      class="toast show align-items-center border-0 rounded-3 shadow mb-2"
      :class="obtenerClaseToast(item.tipo)"
      role="alert"
    >
      <div class="d-flex align-items-center">
        <div class="toast-body d-flex align-items-center gap-2 fw-semibold small py-2 px-3">
          <component
            :is="obtenerIconoToast(item.tipo)"
            :size="18"
            animate
            class="flex-shrink-0"
          />
          <span>{{ item.mensaje }}</span>
        </div>
        <button
          type="button"
          class="btn-close me-2 m-auto"
          :class="item.tipo === 'warning' ? '' : 'btn-close-white'"
          aria-label="Cerrar notificación"
          @click="cerrarToast(item.id)"
        ></button>
      </div>
    </div>
  </div>
</template>
