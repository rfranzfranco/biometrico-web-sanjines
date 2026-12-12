<script setup>
import BsModal from '../components/BsModal.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import { ref, computed, onMounted } from 'vue'
import { useAsistenciaStore } from '../stores/asistenciaStore'
import {
  ActivityIcon,
  AnimateIcon,
  CalendarCheckIcon,
  CircleCheckIcon,
  ClockIcon,
  EyeIcon,
  LogInIcon,
  LogOutIcon,
  RadioIcon,
  RefreshCwIcon,
  SearchIcon,
} from '../components/animate-ui/icons'

const asistenciaStore = useAsistenciaStore()
const detalleSeleccionado = ref(null)
const modalDetalleAbierto = ref(false)

const {
  currentPage: paginaMonitoreo,
  pageSize: tamanoPaginaMonitoreo,
  pageSizeOptions: opcionesTamanoMonitoreo,
  totalItems: totalJornadasPaginadas,
  totalPages: totalPaginasMonitoreo,
  paginatedItems: jornadasPaginadas,
} = usePagination(() => asistenciaStore.jornadasFiltradas, {
  initialPageSize: 10,
  resetDeps: [
    () => asistenciaStore.fechaFiltro,
    () => asistenciaStore.filtroTexto,
    () => asistenciaStore.filtroEstado,
  ],
})

const CLASES_ASISTENCIA = {
  success: 'bg-success',
  warning: 'bg-warning text-dark',
  danger: 'bg-danger',
  info: 'bg-info',
}

onMounted(async () => {
  await Promise.all([
    asistenciaStore.cargarMarcaciones(asistenciaStore.fechaFiltro || null),
    asistenciaStore.cargarToleranciaOficial(),
  ])
})

async function recargarPorFecha() {
  await asistenciaStore.cargarMarcaciones(asistenciaStore.fechaFiltro || null)
}

async function setFechaHoy() {
  asistenciaStore.fechaFiltro = asistenciaStore.fechaHoyISO()
  await recargarPorFecha()
}

async function setVerTodo() {
  asistenciaStore.fechaFiltro = ''
  await recargarPorFecha()
}

const descripcionFiltroTexto = computed(() => {
  if (!asistenciaStore.fechaFiltro) {
    return 'Historial completo (Todas las fechas registradas)'
  }
  const hoy = asistenciaStore.fechaHoyISO()
  if (asistenciaStore.fechaFiltro === hoy) {
    return 'Jornada de hoy (Tiempo Real)'
  }
  return `Jornada del ${asistenciaStore.fechaFiltro}`
})

function verDetalleJornada(j) {
  detalleSeleccionado.value = j
  modalDetalleAbierto.value = true
}

function cerrarDetalle() {
  modalDetalleAbierto.value = false
  detalleSeleccionado.value = null
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">
    <!-- 0. ENCABEZADO INSTITUCIONAL Y FILTROS DE FECHA                            -->
    <div class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body">
      <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <ActivityIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">Operación</span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">Turno Mañana</span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Monitoreo de Asistencia
            </h1>
            <p class="text-secondary small mb-2">
              Supervisión en vivo de marcaciones dactilares del personal de la U.E. José Ignacio de Sanjinés 1.
            </p>
            <div class="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill bg-body-tertiary border small text-secondary">
              <RadioIcon :size="13" animate-on-view class="text-success" />
              <span class="fw-semibold">{{ descripcionFiltroTexto }}</span>
            </div>
          </div>
        </div>

        <!-- Controles de Fecha -->
        <div class="d-flex flex-wrap align-items-center gap-2">
          <input
            v-model="asistenciaStore.fechaFiltro"
            type="date"
            class="form-control form-control-sm font-monospace fw-semibold"
            style="width: 150px"
            title="Seleccionar fecha a consultar"
            @change="recargarPorFecha"
          />

          <button
            type="button"
            class="btn btn-sm rounded-pill px-3 fw-bold"
            :class="asistenciaStore.fechaFiltro === asistenciaStore.fechaHoyISO() ? 'btn-primary' : 'btn-outline-secondary'"
            @click="setFechaHoy"
          >
            Hoy
          </button>

          <button
            type="button"
            class="btn btn-sm rounded-pill px-3 fw-bold"
            :class="!asistenciaStore.fechaFiltro ? 'btn-primary' : 'btn-outline-secondary'"
            @click="setVerTodo"
          >
            Ver Todo
          </button>

          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-icon-sm btn-outline-secondary rounded-circle"
              :disabled="asistenciaStore.isLoading"
              @click="recargarPorFecha"
              title="Actualizar registros"
            >
              <RefreshCwIcon :size="15" animation="rotate" />
            </button>
          </AnimateIcon>
        </div>
      </div>
    </div>

    <!-- 1. KPIS DE LA JORNADA                                                     -->
    <div class="row g-3">
      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Total Jornadas</span>
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <CalendarCheckIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-body font-monospace">{{ asistenciaStore.metricasVista.totalJornadas }}</div>
            <small class="text-secondary">Ingresos registrados en la vista</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Puntuales</span>
              <div class="stat-icon-badge bg-success bg-opacity-10 text-success">
                <CircleCheckIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-success font-monospace">{{ asistenciaStore.metricasVista.totalPuntuales }}</div>
            <small class="text-secondary">En horario o dentro de tolerancia</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Con Atraso</span>
              <div class="stat-icon-badge bg-warning bg-opacity-10 text-warning">
                <ClockIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-warning font-monospace">{{ asistenciaStore.metricasVista.totalAtrasos }}</div>
            <small class="text-secondary">Con minutos computados</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Salidas Concluidas</span>
              <div class="stat-icon-badge bg-secondary bg-opacity-10 text-secondary">
                <LogOutIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-secondary font-monospace">{{ asistenciaStore.metricasVista.totalSalidas }}</div>
            <small class="text-secondary">Jornadas finalizadas</small>
          </div>
        </AnimateIcon>
      </div>
    </div>

    <!-- 2. TABLA CONSOLIDADA DE ASISTENCIAS DIARIAS                               -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <!-- Filtros Rápidos -->
      <div class="p-3 border-bottom d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div class="input-group input-group-sm" style="max-width: 380px">
          <span class="input-group-text bg-body-tertiary text-secondary">
            <SearchIcon :size="14" />
          </span>
          <input
            v-model="asistenciaStore.filtroTexto"
            type="text"
            class="form-control"
            placeholder="Buscar por funcionario, CI o cargo..."
          />
        </div>

        <div class="btn-group btn-group-sm">
          <button
            type="button"
            class="btn btn-outline-secondary"
            :class="{ active: asistenciaStore.filtroEstado === 'Todos' }"
            @click="asistenciaStore.filtroEstado = 'Todos'"
          >
            Todos
          </button>
          <button
            type="button"
            class="btn btn-outline-success"
            :class="{ active: asistenciaStore.filtroEstado === 'Puntual' }"
            @click="asistenciaStore.filtroEstado = 'Puntual'"
          >
            Puntuales
          </button>
          <button
            type="button"
            class="btn btn-outline-danger"
            :class="{ active: asistenciaStore.filtroEstado === 'Atraso' }"
            @click="asistenciaStore.filtroEstado = 'Atraso'"
          >
            Con Atraso
          </button>
          <button
            type="button"
            class="btn btn-outline-secondary"
            :class="{ active: asistenciaStore.filtroEstado === 'Salida' }"
            @click="asistenciaStore.filtroEstado = 'Salida'"
          >
            Con Salida
          </button>
        </div>
      </div>

      <!-- Tabla -->
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 28%">Funcionario Escolar</th>
              <th scope="col" style="width: 12%">Fecha</th>
              <th scope="col" style="width: 16%">Marcación Entrada</th>
              <th scope="col" style="width: 16%">Marcación Salida</th>
              <th scope="col" style="width: 12%">Atraso</th>
              <th scope="col" style="width: 10%">Estado</th>
              <th scope="col" class="text-end pe-3" style="width: 6%">Detalle</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="asistenciaStore.errorMessage && asistenciaStore.jornadasFiltradas.length === 0">
              <td colspan="7" class="text-center py-5">
                <div class="alert alert-danger d-inline-flex flex-column align-items-center gap-2 mb-0 px-4 py-3" role="alert">
                  <span class="fw-semibold small">{{ asistenciaStore.errorMessage }}</span>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger rounded-pill px-3"
                    @click="recargarPorFecha"
                  >
                    Reintentar conexión
                  </button>
                </div>
              </td>
            </tr>

            <tr v-else-if="asistenciaStore.isLoading && asistenciaStore.jornadasFiltradas.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary">
                <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                <span class="small fw-semibold">Cargando registros de asistencia...</span>
              </td>
            </tr>

            <tr v-else-if="asistenciaStore.jornadasFiltradas.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary">
                <ClockIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron marcaciones para el filtro indicado.</p>
              </td>
            </tr>

            <tr
              v-for="j in jornadasPaginadas"
              :key="`${j.id_personal}-${j.fecha}`"
            >
              <!-- Funcionario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold small flex-shrink-0" style="width: 32px; height: 32px">
                    {{ j.iniciales || 'U' }}
                  </div>
                  <div class="text-truncate">
                    <span class="d-block fw-bold text-body small text-truncate">
                      {{ j.nombre_funcionario }}
                    </span>
                    <small class="text-secondary" style="font-size: 0.72rem">
                      {{ j.cargo }} • CI: {{ j.ci }}
                    </small>
                  </div>
                </div>
              </td>

              <!-- Fecha -->
              <td>
                <span class="font-monospace small text-body">{{ j.fecha }}</span>
              </td>

              <!-- Entrada -->
              <td>
                <div v-if="j.entrada" class="d-flex align-items-center gap-2">
                  <LogInIcon :size="14" class="text-success" />
                  <span class="font-monospace fw-bold small text-body">{{ j.entrada.horaFormateada }}</span>
                  <span
                    class="badge"
                    :class="CLASES_ASISTENCIA[j.entrada.varianteEstado] || 'bg-secondary'"
                    style="font-size: 0.65rem"
                  >
                    {{ j.entrada.esPuntual ? 'Puntual' : j.entrada.esTolerancia ? 'Tolerancia' : 'Atraso' }}
                  </span>
                </div>
                <span v-else class="text-secondary small fst-italic">Sin marca</span>
              </td>

              <!-- Salida -->
              <td>
                <div v-if="j.salida" class="d-flex align-items-center gap-2">
                  <LogOutIcon :size="14" class="text-secondary" />
                  <span class="font-monospace fw-bold small text-body">{{ j.salida.horaFormateada }}</span>
                  <span class="badge bg-secondary" style="font-size: 0.65rem">Registrada</span>
                </div>
                <span v-else class="text-secondary small fst-italic">Pendiente</span>
              </td>

              <!-- Atraso -->
              <td>
                <span
                  class="font-monospace fw-bold small"
                  :class="j.entrada?.esAtraso ? 'text-danger' : j.entrada?.esTolerancia ? 'text-warning' : 'text-success'"
                >
                  {{ j.entrada?.minutos_atraso ? `${j.entrada.minutos_atraso} min` : '0 min' }}
                </span>
              </td>

              <!-- Estado -->
              <td>
                <span
                  class="badge rounded-pill"
                  :class="
                    j.entrada?.esPuntual
                      ? 'bg-success bg-opacity-10 text-success border border-success border-opacity-25'
                      : j.entrada?.esTolerancia
                        ? 'bg-warning bg-opacity-10 text-warning-emphasis border border-warning border-opacity-25'
                        : j.entrada?.esAtraso
                          ? 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25'
                          : 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25'
                  "
                  style="font-size: 0.7rem"
                >
                  {{ j.entrada ? j.entrada.estado_asistencia : 'Ausente' }}
                </span>
              </td>

              <!-- Detalle -->
              <td class="text-end pe-3">
                <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    type="button"
                    class="btn btn-icon-xs btn-outline-secondary rounded-circle"
                    @click="verDetalleJornada(j)"
                    title="Ver detalle de asistencia"
                  >
                    <EyeIcon :size="14" />
                  </button>
                </AnimateIcon>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination
        v-model:current-page="paginaMonitoreo"
        v-model:page-size="tamanoPaginaMonitoreo"
        :total-pages="totalPaginasMonitoreo"
        :total-items="totalJornadasPaginadas"
        :page-size-options="opcionesTamanoMonitoreo"
        item-label="jornadas"
        aria-label="Paginación de monitoreo de asistencia"
      />
    </div>

    <!-- MODAL DE INSPECCIÓN DETALLADA DE LA JORNADA                               -->
    <BsModal :model-value="modalDetalleAbierto && detalleSeleccionado" @update:model-value="cerrarDetalle()" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <h5 class="modal-title fw-bold text-body">Detalle de Marcación de Asistencia</h5>
        <button type="button" class="btn-close" @click="cerrarDetalle"></button>
      </div>

      <div class="modal-body p-4">
        <div class="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
          <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold fs-4 flex-shrink-0" style="width: 48px; height: 48px">
            {{ detalleSeleccionado.iniciales || 'U' }}
          </div>
          <div>
            <h6 class="fw-bold mb-0 text-body">{{ detalleSeleccionado.nombre_funcionario }}</h6>
            <small class="text-secondary">{{ detalleSeleccionado.cargo }} • CI: {{ detalleSeleccionado.ci }}</small>
          </div>
        </div>

        <div class="row g-3 small">
          <div class="col-6">
            <span class="text-secondary d-block">Fecha:</span>
            <strong class="font-monospace text-body">{{ detalleSeleccionado.fecha }}</strong>
          </div>
          <div class="col-6">
            <span class="text-secondary d-block">Ítem Presupuestario:</span>
            <strong class="text-body">{{ detalleSeleccionado.item || 'S/I' }}</strong>
          </div>
          <div class="col-6">
            <span class="text-secondary d-block">Hora Entrada Registrada:</span>
            <strong class="font-monospace text-success">{{ detalleSeleccionado.entrada?.horaFormateada || 'Sin marca' }}</strong>
          </div>
          <div class="col-6">
            <span class="text-secondary d-block">Hora Salida Registrada:</span>
            <strong class="font-monospace text-primary">{{ detalleSeleccionado.salida?.horaFormateada || 'Sin marca' }}</strong>
          </div>
          <div class="col-6">
            <span class="text-secondary d-block">Minutos de Atraso:</span>
            <strong :class="detalleSeleccionado.entrada?.minutos_atraso ? 'text-danger' : 'text-success'">
              {{ detalleSeleccionado.entrada?.minutos_atraso || 0 }} minutos
            </strong>
          </div>
          <div class="col-6">
            <span class="text-secondary d-block">Tolerancia Normativa:</span>
            <strong>{{ asistenciaStore.toleranciaOficial }} minutos reglamentarios</strong>
          </div>
          <div class="col-12">
            <span class="text-secondary d-block">Observaciones de Entrada:</span>
            <div class="p-3 rounded-3 bg-body-tertiary border mt-1">
              {{ detalleSeleccionado.entrada?.observaciones || 'Marcación registrada mediante lector DigitalPersona U.are.U 4500.' }}
            </div>
          </div>
          <div v-if="detalleSeleccionado.salida?.observaciones" class="col-12">
            <span class="text-secondary d-block">Observaciones de Salida:</span>
            <div class="p-3 rounded-3 bg-body-tertiary border mt-1">
              {{ detalleSeleccionado.salida.observaciones }}
            </div>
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
