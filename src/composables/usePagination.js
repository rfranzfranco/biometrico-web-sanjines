import { computed, ref, toValue, watch } from 'vue'

const DEFAULT_PAGE_SIZE = 10
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 15, 25, 50]

function sanitizePositiveInt(value, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 1) return fallback
  return Math.floor(num)
}

/**
 * Composable genérico y reactivo de paginación en cliente sobre colecciones filtradas.
 * Mantiene la colección original intacta para KPIs globales y exportaciones.
 *
 * @param {import('vue').MaybeRefOrGetter<Array>} itemsSource - Lista filtrada (ref, computed o getter)
 * @param {object} [options]
 * @param {number} [options.initialPageSize=10] - Cantidad inicial de registros por página
 * @param {number[]} [options.pageSizeOptions=[10, 15, 25, 50]] - Opciones del selector de tamaño
 * @param {Array} [options.resetDeps=[]] - Fuentes reactivas/getters cuyo cambio reinicia a la página 1
 */
export function usePagination(itemsSource, options = {}) {
  const initialSize = sanitizePositiveInt(options.initialPageSize, DEFAULT_PAGE_SIZE)
  const rawOptions = Array.isArray(options.pageSizeOptions)
    ? options.pageSizeOptions
    : DEFAULT_PAGE_SIZE_OPTIONS

  const pageSizeOptions = computed(() => {
    const unique = new Set(
      rawOptions.map((n) => sanitizePositiveInt(n, 0)).filter((n) => n >= 1),
    )
    unique.add(initialSize)
    return Array.from(unique).sort((a, b) => a - b)
  })

  const currentPage = ref(1)
  const pageSize = ref(initialSize)

  const items = computed(() => {
    const resolved = toValue(itemsSource)
    return Array.isArray(resolved) ? resolved : []
  })

  const totalItems = computed(() => items.value.length)

  const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize.value)))

  const startIndex = computed(() =>
    totalItems.value === 0 ? 0 : (currentPage.value - 1) * pageSize.value,
  )

  const endIndex = computed(() => Math.min(startIndex.value + pageSize.value, totalItems.value))

  const startItem = computed(() => (totalItems.value === 0 ? 0 : startIndex.value + 1))

  const endItem = computed(() => endIndex.value)

  const paginatedItems = computed(() => items.value.slice(startIndex.value, endIndex.value))

  const hasPrev = computed(() => currentPage.value > 1)
  const hasNext = computed(() => currentPage.value < totalPages.value)

  function goToPage(page) {
    const target = sanitizePositiveInt(page, 1)
    currentPage.value = Math.min(Math.max(1, target), totalPages.value)
  }

  function nextPage() {
    if (hasNext.value) {
      currentPage.value += 1
    }
  }

  function prevPage() {
    if (hasPrev.value) {
      currentPage.value -= 1
    }
  }

  function firstPage() {
    currentPage.value = 1
  }

  function lastPage() {
    currentPage.value = totalPages.value
  }

  function setPageSize(size) {
    const nextSize = sanitizePositiveInt(size, initialSize)
    if (pageSize.value !== nextSize) {
      pageSize.value = nextSize
    }
    currentPage.value = 1
  }

  function resetPage() {
    currentPage.value = 1
  }

  // Asegurar que la página activa nunca quede fuera de rango si el conjunto se reduce
  watch(totalPages, (nuevoTotal) => {
    if (currentPage.value > nuevoTotal) {
      currentPage.value = Math.max(1, nuevoTotal)
    }
  })

  // Al cambiar el tamaño de página, volver a la primera página
  watch(pageSize, () => {
    currentPage.value = 1
  })

  // Reiniciar a página 1 cuando cambien los filtros externos asociados
  if (Array.isArray(options.resetDeps) && options.resetDeps.length > 0) {
    watch(options.resetDeps, () => {
      currentPage.value = 1
    })
  }

  return {
    currentPage,
    pageSize,
    pageSizeOptions,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    startItem,
    endItem,
    paginatedItems,
    hasPrev,
    hasNext,
    goToPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage,
    setPageSize,
    resetPage,
  }
}
