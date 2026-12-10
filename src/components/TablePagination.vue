<script setup>
// Paginador accesible Bootstrap 5 (modo completo y compacto, Claro/Oscuro y oculto al imprimir vía .no-print).
import { computed, useId } from 'vue'

const props = defineProps({
  currentPage: {
    type: Number,
    required: true,
  },
  totalPages: {
    type: Number,
    required: true,
  },
  totalItems: {
    type: Number,
    required: true,
  },
  pageSize: {
    type: Number,
    required: true,
  },
  pageSizeOptions: {
    type: Array,
    default: () => [10, 15, 25, 50],
  },
  compact: {
    type: Boolean,
    default: false,
  },
  itemLabel: {
    type: String,
    default: 'registros',
  },
  ariaLabel: {
    type: String,
    default: 'Paginación de resultados',
  },
  hideOnSinglePage: {
    type: Boolean,
    default: null,
  },
})

const emit = defineEmits(['update:currentPage', 'update:pageSize'])

const selectId = useId()

const shouldHideSinglePage = computed(() =>
  props.hideOnSinglePage === null ? props.compact : props.hideOnSinglePage,
)

const visible = computed(() => {
  if (props.totalItems <= 0) return false
  if (shouldHideSinglePage.value && props.totalPages <= 1) return false
  return true
})

const startItem = computed(() =>
  props.totalItems === 0 ? 0 : (props.currentPage - 1) * props.pageSize + 1,
)

const endItem = computed(() => Math.min(props.currentPage * props.pageSize, props.totalItems))

const canPrev = computed(() => props.currentPage > 1)
const canNext = computed(() => props.currentPage < props.totalPages)

// Ventana estable de botones numéricos con puntos suspensivos cuando hay más de 7 páginas
const pageItems = computed(() => {
  const total = Math.max(1, props.totalPages)
  const current = Math.min(Math.max(1, props.currentPage), total)

  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => ({
      type: 'page',
      value: idx + 1,
      key: `p-${idx + 1}`,
    }))
  }

  const items = [{ type: 'page', value: 1, key: 'p-1' }]

  if (current <= 3) {
    for (let p = 2; p <= 4; p += 1) {
      items.push({ type: 'page', value: p, key: `p-${p}` })
    }
    items.push({ type: 'ellipsis', key: 'e-end' })
  } else if (current >= total - 2) {
    items.push({ type: 'ellipsis', key: 'e-start' })
    for (let p = total - 3; p <= total - 1; p += 1) {
      items.push({ type: 'page', value: p, key: `p-${p}` })
    }
  } else {
    items.push({ type: 'ellipsis', key: 'e-start' })
    for (let p = current - 1; p <= current + 1; p += 1) {
      items.push({ type: 'page', value: p, key: `p-${p}` })
    }
    items.push({ type: 'ellipsis', key: 'e-end' })
  }

  items.push({ type: 'page', value: total, key: `p-${total}` })
  return items
})

function seleccionarPagina(page) {
  const clamped = Math.min(Math.max(1, Number(page) || 1), Math.max(1, props.totalPages))
  if (clamped !== props.currentPage) {
    emit('update:currentPage', clamped)
  }
}

function onChangePageSize(event) {
  const nextSize = Number(event.target.value)
  if (Number.isFinite(nextSize) && nextSize >= 1) {
    emit('update:pageSize', nextSize)
  }
}
</script>

<template>
  <!-- MODO COMPACTO (Paneles laterales y pestañas operativas) -->
  <div
    v-if="visible && compact"
    class="table-pagination-compact d-flex align-items-center justify-content-between gap-2 pt-2 mt-2 border-top no-print"
  >
    <span class="small text-secondary tabular-nums text-nowrap" style="font-size: 0.74rem">
      <strong class="text-body">{{ startItem }}–{{ endItem }}</strong> de {{ totalItems }}
    </span>

    <nav :aria-label="ariaLabel">
      <ul class="pagination pagination-sm pagination-sanjines mb-0 align-items-center">
        <li class="page-item" :class="{ disabled: !canPrev }">
          <button
            type="button"
            class="page-link"
            aria-label="Página anterior"
            :disabled="!canPrev"
            @click="seleccionarPagina(currentPage - 1)"
          >
            <span aria-hidden="true">&lsaquo;</span>
          </button>
        </li>

        <li class="page-item disabled">
          <span class="page-link pagination-compact-indicator tabular-nums">
            {{ currentPage }} / {{ totalPages }}
          </span>
        </li>

        <li class="page-item" :class="{ disabled: !canNext }">
          <button
            type="button"
            class="page-link"
            aria-label="Página siguiente"
            :disabled="!canNext"
            @click="seleccionarPagina(currentPage + 1)"
          >
            <span aria-hidden="true">&rsaquo;</span>
          </button>
        </li>
      </ul>
    </nav>
  </div>

  <!-- MODO COMPLETO (Tablas principales de módulos) -->
  <div
    v-else-if="visible"
    class="table-pagination-bar d-flex flex-column flex-md-row align-items-center justify-content-between gap-2 px-3 py-2 border-top bg-body-tertiary bg-opacity-50 no-print"
  >
    <div class="small text-secondary tabular-nums">
      Mostrando <strong class="text-body">{{ startItem }}–{{ endItem }}</strong> de
      <strong class="text-body">{{ totalItems }}</strong> {{ itemLabel }}
    </div>

    <div class="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-sm-3">
      <div v-if="pageSizeOptions.length > 1" class="d-flex align-items-center gap-2">
        <label :for="selectId" class="small text-secondary mb-0 text-nowrap"> Por página </label>
        <select
          :id="selectId"
          class="form-select form-select-sm w-auto tabular-nums pagination-size-select"
          :value="pageSize"
          @change="onChangePageSize"
        >
          <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">
            {{ opt }}
          </option>
        </select>
      </div>

      <nav :aria-label="ariaLabel">
        <ul class="pagination pagination-sm pagination-sanjines mb-0">
          <li class="page-item" :class="{ disabled: !canPrev }">
            <button
              type="button"
              class="page-link"
              aria-label="Página anterior"
              :disabled="!canPrev"
              @click="seleccionarPagina(currentPage - 1)"
            >
              <span aria-hidden="true">&lsaquo;</span>
            </button>
          </li>

          <li
            v-for="item in pageItems"
            :key="item.key"
            class="page-item"
            :class="{
              active: item.type === 'page' && item.value === currentPage,
              disabled: item.type === 'ellipsis',
            }"
          >
            <span v-if="item.type === 'ellipsis'" class="page-link" aria-hidden="true">&hellip;</span>
            <button
              v-else
              type="button"
              class="page-link tabular-nums"
              :aria-label="`Página ${item.value}`"
              :aria-current="item.value === currentPage ? 'page' : undefined"
              @click="seleccionarPagina(item.value)"
            >
              {{ item.value }}
            </button>
          </li>

          <li class="page-item" :class="{ disabled: !canNext }">
            <button
              type="button"
              class="page-link"
              aria-label="Página siguiente"
              :disabled="!canNext"
              @click="seleccionarPagina(currentPage + 1)"
            >
              <span aria-hidden="true">&rsaquo;</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  </div>
</template>
