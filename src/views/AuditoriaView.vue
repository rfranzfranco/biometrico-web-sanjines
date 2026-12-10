<script setup>
import BsModal from '../components/BsModal.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import { useToast } from '../composables/useToast'
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useAuditoriaStore } from '../stores/auditoriaStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  DownloadIcon,
  EyeIcon,
  LayersIcon,
  LockIcon,
  PrinterIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  XIcon,
} from '../components/animate-ui/icons'

const auditoriaStore = useAuditoriaStore()
const authStore = useAuthStore()
const { mostrarToast } = useToast()

const modalDetalleAbierto = ref(false)
const eventoSeleccionado = ref(null)
const imprimiendo = ref(false)

const {
  currentPage: paginaAuditoria,
  pageSize: tamanoPaginaAuditoria,
  pageSizeOptions: opcionesTamanoAuditoria,
  totalItems: totalEventosPaginados,
  totalPages: totalPaginasAuditoria,
  paginatedItems: eventosPaginados,
} = usePagination(() => auditoriaStore.eventosFiltrados, {
  initialPageSize: 15,
  resetDeps: [
    () => auditoriaStore.filtroTexto,
    () => auditoriaStore.filtroModulo,
    () => auditoriaStore.filtroSeveridad,
    () => auditoriaStore.filtroDesde,
    () => auditoriaStore.filtroHasta,
  ],
})

const eventosVisibles = computed(() =>
  imprimiendo.value ? auditoriaStore.eventosFiltrados : eventosPaginados.value,
)

function activarModoImpresion() {
  imprimiendo.value = true
}

function desactivarModoImpresion() {
  imprimiendo.value = false
}

const CLASES_SEVERIDAD = {
  danger: 'bg-danger-subtle text-danger-emphasis border border-danger-subtle',
  warning: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  info: 'bg-info-subtle text-info-emphasis border border-info-subtle',
  neutral: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle',
}

onMounted(async () => {
  window.addEventListener('beforeprint', activarModoImpresion)
  window.addEventListener('afterprint', desactivarModoImpresion)
  await auditoriaStore.cargarEventos()
})

onUnmounted(() => {
  window.removeEventListener('beforeprint', activarModoImpresion)
  window.removeEventListener('afterprint', desactivarModoImpresion)
})

function abrirDetalle(e) {
  eventoSeleccionado.value = e
  modalDetalleAbierto.value = true
}

function cerrarDetalle() {
  modalDetalleAbierto.value = false
  eventoSeleccionado.value = null
}

async function onActualizarBitacora() {
  await auditoriaStore.cargarEventos()
  if (!auditoriaStore.errorMessage) {
    mostrarToast('Bitácora de auditoría actualizada.')
  }
}

async function onCambioRangoFecha() {
  if (
    auditoriaStore.filtroDesde &&
    auditoriaStore.filtroHasta &&
    auditoriaStore.filtroDesde > auditoriaStore.filtroHasta
  ) {
    mostrarToast('La fecha inicial no puede ser posterior a la fecha final.', 'error')
    return
  }
  await auditoriaStore.cargarEventos()
}

function onExportarCSV() {
  const ok = auditoriaStore.exportarCSV()
  if (ok) {
    mostrarToast('Bitácora exportada en formato CSV.')
  } else {
    mostrarToast('No hay eventos visibles para exportar.', 'info')
  }
}

async function imprimir() {
  imprimiendo.value = true
  await nextTick()
  try {
    window.print()
  } finally {
    imprimiendo.value = false
  }
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">
    <!-- 0. ENCABEZADO Y ACCIONES DE SEGURIDAD                                     -->
    <header class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body no-print">
      <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <ShieldAlertIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">Reportes y Ajustes</span>
              <span class="badge bg-danger text-uppercase fw-semibold" style="font-size: 0.68rem">Dirección y Administración</span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Auditoría del Sistema
            </h1>
            <p class="text-secondary small mb-0">
              U.E. José Ignacio de Sanjinés 1 • Registro inmutable de transacciones, altas, modificaciones y accesos institucionales.
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 rounded-pill px-3 shadow-xs"
              :disabled="auditoriaStore.cargando"
              @click="onActualizarBitacora"
              title="Recargar registros recientes de la bitácora"
            >
              <RefreshCwIcon :size="15" />
              <span class="d-none d-sm-inline">Actualizar</span>
            </button>
          </AnimateIcon>

          <AnimateIcon
            v-if="!authStore.isDirectora"
            animate-on-hover
            animate-on-tap
            complete-on-stop
            as-child
          >
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 rounded-pill px-3 shadow-xs"
              :disabled="auditoriaStore.cargando || auditoriaStore.eventosFiltrados.length === 0"
              @click="onExportarCSV"
              title="Exportar archivo CSV de bitácora"
            >
              <DownloadIcon :size="15" />
              <span class="d-none d-sm-inline">Exportar Bitácora</span>
            </button>
          </AnimateIcon>

          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-primary d-flex align-items-center gap-2 rounded-pill px-3 fw-bold shadow-xs"
              @click="imprimir"
              title="Imprimir acta oficial de auditoría"
            >
              <PrinterIcon :size="15" />
              <span>Imprimir Acta</span>
            </button>
          </AnimateIcon>
        </div>
      </div>
    </header>

    <!-- 1. KPIS DE AUDITORÍA Y SEGURIDAD                                          -->
    <div class="row g-3 no-print">
      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Total Transacciones</span>
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <LayersIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-body font-monospace">{{ auditoriaStore.metricas.total }}</div>
            <small class="text-secondary">Eventos registrados en bitácora</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Eventos Críticos</span>
              <div class="stat-icon-badge bg-danger bg-opacity-10 text-danger">
                <ShieldAlertIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-danger font-monospace">{{ auditoriaStore.metricas.criticos }}</div>
            <small class="text-secondary">Bajas o acciones de alto impacto</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Advertencias</span>
              <div class="stat-icon-badge bg-warning bg-opacity-10 text-warning">
                <TriangleAlertIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-warning font-monospace">{{ auditoriaStore.metricas.advertencias }}</div>
            <small class="text-secondary">Modificaciones y rechazos</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Accesos al Sistema</span>
              <div class="stat-icon-badge bg-success bg-opacity-10 text-success">
                <LockIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-success font-monospace">{{ auditoriaStore.metricas.accesos }}</div>
            <small class="text-secondary">Eventos de inicio y cierre de sesión</small>
          </div>
        </AnimateIcon>
      </div>
    </div>

    <!-- 2. FILTROS Y BÚSQUEDA DE BITÁCORA                                         -->
    <div class="card border shadow-xs rounded-4 p-3 bg-body no-print">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-lg-4">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary text-secondary">
              <SearchIcon :size="14" />
            </span>
            <input
              v-model="auditoriaStore.filtroTexto"
              type="text"
              class="form-control"
              placeholder="Buscar por usuario, responsable, IP o descripción..."
            />
            <AnimateIcon v-if="auditoriaStore.filtroTexto" animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-outline-secondary"
                @click="auditoriaStore.filtroTexto = ''"
                title="Limpiar texto de búsqueda"
              >
                <XIcon :size="14" />
              </button>
            </AnimateIcon>
          </div>
        </div>

        <div class="col-sm-6 col-lg-2">
          <select v-model="auditoriaStore.filtroModulo" class="form-select form-select-sm">
            <option value="Todos">Todos los módulos</option>
            <option
              v-for="m in auditoriaStore.modulosDisponibles"
              :key="m"
              :value="m"
            >
              {{ m }}
            </option>
          </select>
        </div>

        <div class="col-sm-6 col-lg-2">
          <select v-model="auditoriaStore.filtroSeveridad" class="form-select form-select-sm">
            <option value="Todos">Todas las severidades</option>
            <option value="Info">Info</option>
            <option value="Advertencia">Advertencia</option>
            <option value="Crítico">Crítico</option>
          </select>
        </div>

        <div class="col-6 col-md-4 col-lg-2">
          <input
            v-model="auditoriaStore.filtroDesde"
            type="date"
            class="form-control form-control-sm"
            title="Filtrar desde fecha"
            aria-label="Desde fecha"
            @change="onCambioRangoFecha"
          />
        </div>

        <div class="col-6 col-md-4 col-lg-2">
          <input
            v-model="auditoriaStore.filtroHasta"
            type="date"
            class="form-control form-control-sm"
            title="Filtrar hasta fecha"
            aria-label="Hasta fecha"
            @change="onCambioRangoFecha"
          />
        </div>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2 pt-2 border-top small text-secondary">
        <div class="d-flex flex-wrap align-items-center gap-3">
          <span>Mostrando <strong>{{ auditoriaStore.eventosFiltrados.length }}</strong> de {{ auditoriaStore.eventos.length }} registros cargados</span>
          <span v-if="auditoriaStore.filtroDesde || auditoriaStore.filtroHasta">
            Rango: {{ auditoriaStore.filtroDesde || 'Inicio' }} — {{ auditoriaStore.filtroHasta || 'Hoy' }}
          </span>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold"
          @click="auditoriaStore.limpiarFiltros"
        >
          Limpiar filtros
        </button>
      </div>
    </div>

    <!-- 3. TABLA DE BITÁCORA DE AUDITORÍA                                         -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0 font-monospace" style="font-size: 0.8rem">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 17%">Fecha y Hora</th>
              <th scope="col" style="width: 15%">Módulo</th>
              <th scope="col" style="width: 12%">Acción</th>
              <th scope="col" style="width: 19%">Responsable / IP</th>
              <th scope="col" style="width: 10%">Severidad</th>
              <th scope="col" style="width: 21%">Descripción</th>
              <th scope="col" class="text-end pe-3 no-print" style="width: 6%">Ver</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="auditoriaStore.errorMessage && auditoriaStore.eventos.length === 0">
              <td colspan="7" class="text-center py-5 font-sans">
                <div class="alert alert-danger d-inline-flex flex-column align-items-center gap-2 mb-0 px-4 py-3" role="alert">
                  <span class="fw-semibold small">{{ auditoriaStore.errorMessage }}</span>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger rounded-pill px-3"
                    @click="auditoriaStore.cargarEventos()"
                  >
                    Reintentar conexión
                  </button>
                </div>
              </td>
            </tr>

            <tr v-else-if="auditoriaStore.cargando && auditoriaStore.eventos.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary font-sans">
                <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                <span class="small fw-semibold">Cargando bitácora de auditoría...</span>
              </td>
            </tr>

            <tr v-else-if="auditoriaStore.eventosFiltrados.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary font-sans">
                <ShieldCheckIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron eventos con los filtros seleccionados.</p>
              </td>
            </tr>

            <tr
              v-for="e in eventosVisibles"
              :key="e.id_auditoria"
            >
              <!-- Fecha y Hora -->
              <td class="ps-3 text-body font-monospace text-nowrap">
                {{ e.fecha_hora }}
              </td>

              <!-- Módulo -->
              <td class="font-sans">
                <span class="badge bg-body-tertiary text-body border" style="font-size: 0.7rem">
                  {{ e.modulo }}
                </span>
              </td>

              <!-- Acción -->
              <td>
                <span class="fw-bold text-primary font-monospace">{{ e.accion }}</span>
              </td>

              <!-- Responsable / IP -->
              <td class="font-sans">
                <span class="d-block fw-semibold text-body small text-truncate" style="max-width: 210px">
                  {{ e.nombre_responsable || e.usuario }}
                </span>
                <small class="text-secondary font-monospace" style="font-size: 0.7rem">
                  {{ e.usuario }} • IP: {{ e.ip_origen || '127.0.0.1' }}
                </small>
              </td>

              <!-- Severidad -->
              <td>
                <span
                  class="badge text-uppercase"
                  :class="CLASES_SEVERIDAD[e.varianteSeveridad] || CLASES_SEVERIDAD.neutral"
                  style="font-size: 0.65rem"
                >
                  {{ e.nivel_severidad }}
                </span>
              </td>

              <!-- Descripción -->
              <td class="font-sans text-truncate" style="max-width: 250px" :title="e.descripcion">
                <span class="small text-body">{{ e.descripcion }}</span>
              </td>

              <!-- Ver Detalle -->
              <td class="text-end pe-3 no-print">
                <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    type="button"
                    class="btn btn-icon-xs btn-outline-secondary rounded-circle"
                    @click="abrirDetalle(e)"
                    title="Ver detalle completo del evento"
                  >
                    <EyeIcon :size="13" />
                  </button>
                </AnimateIcon>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination
        v-model:current-page="paginaAuditoria"
        v-model:page-size="tamanoPaginaAuditoria"
        :total-pages="totalPaginasAuditoria"
        :total-items="totalEventosPaginados"
        :page-size-options="opcionesTamanoAuditoria"
        item-label="eventos"
        aria-label="Paginación de bitácora de auditoría"
      />
    </div>

    <!-- MODAL DE DETALLE DEL EVENTO                                               -->
    <BsModal :model-value="modalDetalleAbierto && eventoSeleccionado" @update:model-value="cerrarDetalle()" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <h5 class="modal-title fw-bold text-body">Detalle de Evento de Auditoría</h5>
        <button type="button" class="btn-close" @click="cerrarDetalle"></button>
      </div>

      <div class="modal-body p-4">
        <div class="d-flex align-items-center gap-2 flex-wrap mb-3">
          <span
            class="badge text-uppercase"
            :class="CLASES_SEVERIDAD[eventoSeleccionado.varianteSeveridad] || CLASES_SEVERIDAD.neutral"
          >
            {{ eventoSeleccionado.nivel_severidad }}
          </span>
          <span class="badge bg-body-tertiary text-body border">{{ eventoSeleccionado.modulo }}</span>
          <span class="badge bg-primary">{{ eventoSeleccionado.accion }}</span>
        </div>

        <div class="p-3 rounded-3 bg-body-tertiary border mb-3 small">
          <div class="row g-2">
            <div class="col-6">
              <span class="text-secondary d-block">ID de Registro:</span>
              <strong class="font-monospace">#{{ eventoSeleccionado.id_auditoria }}</strong>
            </div>
            <div class="col-6">
              <span class="text-secondary d-block">Fecha y Hora:</span>
              <strong class="font-monospace">{{ eventoSeleccionado.fecha_hora }}</strong>
            </div>
            <div class="col-6">
              <span class="text-secondary d-block">Responsable:</span>
              <strong>{{ eventoSeleccionado.nombre_responsable || eventoSeleccionado.usuario }}</strong>
            </div>
            <div class="col-6">
              <span class="text-secondary d-block">Rol Institucional:</span>
              <strong>{{ eventoSeleccionado.rol }}</strong>
            </div>
            <div class="col-6">
              <span class="text-secondary d-block">Usuario en Sesión:</span>
              <strong class="font-monospace">{{ eventoSeleccionado.usuario }}</strong>
            </div>
            <div class="col-6">
              <span class="text-secondary d-block">IP de Conexión:</span>
              <strong class="font-monospace">{{ eventoSeleccionado.ip_origen || '127.0.0.1' }}</strong>
            </div>
          </div>
        </div>

        <div class="mb-2">
          <label class="form-label small fw-bold text-secondary">Descripción de la Operación:</label>
          <div class="p-3 rounded-3 bg-body border small text-body">
            {{ eventoSeleccionado.descripcion }}
          </div>
        </div>
      </div>

      <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
        <button type="button" class="btn btn-sm btn-secondary rounded-pill px-4" @click="cerrarDetalle">
          Cerrar Detalle
        </button>
      </div>
    </BsModal>
  </div>
</template>
