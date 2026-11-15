<script setup>
import BsModal from '../components/BsModal.vue'
import { ref, computed, onMounted } from 'vue'
import { useReporteStore } from '../stores/reporteStore'
import { useAuthStore } from '../stores/authStore'
import { mockPersonal } from '../data/mockData'
import {
  AnimateIcon,
  CalendarDaysIcon,
  CircleCheckIcon,
  ClockIcon,
  DownloadIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  PrinterIcon,
  SearchIcon,
} from '../components/animate-ui/icons'

const reporteStore = useReporteStore()
const authStore = useAuthStore()

// Modal de extracto detallado día a día
const modalExtractoAbierto = ref(false)
const extractoSeleccionado = computed(() => reporteStore.extractoSeleccionado)

function nombreFirmaPorCargo(idCargo, respaldo) {
  const planilla = Array.isArray(reporteStore.planillaCompleta) ? reporteStore.planillaCompleta : []
  const dePlanilla = planilla.find(
    (item) => Number(item.funcionario?.id_cargo) === idCargo,
  )?.funcionario?.nombreCompleto
  if (dePlanilla) return `Lic. ${dePlanilla}`
  const deMock = mockPersonal.find((p) => Number(p.id_cargo) === idCargo)
  return deMock
    ? `Lic. ${deMock.nombres} ${deMock.apellido_paterno} ${deMock.apellido_materno || ''}`.trim()
    : respaldo
}

const firmaSecretaria = computed(() => nombreFirmaPorCargo(7, 'Lic. Florentino Marza Martinez'))
const firmaDirectora = computed(() => nombreFirmaPorCargo(1, 'Lic. Betty Cortez Choque'))

onMounted(async () => {
  await reporteStore.cargarPlanilla()
})

async function abrirExtracto(item) {
  await reporteStore.cargarExtracto(item.id_personal)
  modalExtractoAbierto.value = true
}

function cerrarExtracto() {
  modalExtractoAbierto.value = false
  reporteStore.limpiarExtracto()
}

function imprimir() {
  window.print()
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">
    <!-- ========================================================================= -->
    <!-- 0. ENCABEZADO INSTITUCIONAL Y ACCIONES DE EXPORTACIÓN                     -->
    <!-- ========================================================================= -->
    <header class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body no-print">
      <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <FileSpreadsheetIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">
                {{ authStore.isDocente ? 'Registro y Consultas' : 'Reportes y Ajustes' }}
              </span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">DDE Oruro</span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              {{ authStore.isDocente ? 'Historial de Asistencias' : 'Planillas y Reportes de Asistencia' }}
            </h1>
            <p class="text-secondary small mb-0">
              Unidad Educativa José Ignacio de Sanjinés 1 • Consolidación reglamentaria de asistencia, tolerancia y atrasos.
            </p>
          </div>
        </div>

        <!-- Controles de Mes, Descarga e Impresión -->
        <div class="d-flex flex-wrap align-items-center gap-2">
          <!-- Selector de Mes -->
          <div class="d-flex align-items-center gap-2 p-1 rounded-pill bg-body-tertiary border">
            <span class="small fw-bold text-secondary ps-2">Mes:</span>
            <select
              :value="reporteStore.mesSeleccionado"
              class="form-select form-select-sm border-0 bg-transparent fw-bold text-body"
              style="width: auto"
              @change="reporteStore.cambiarMes($event.target.value)"
            >
              <option
                v-for="m in reporteStore.meses"
                :key="m.id"
                :value="m.id"
              >
                {{ m.nombre }} {{ reporteStore.gestionSeleccionada }}
              </option>
            </select>
          </div>

          <!-- Botón Exportar CSV -->
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 rounded-pill px-3 shadow-xs"
              @click="reporteStore.exportarCSV"
              title="Descargar archivo CSV compatible con Excel"
            >
              <DownloadIcon :size="15" />
              <span class="d-none d-sm-inline">Exportar Excel</span>
            </button>
          </AnimateIcon>

          <!-- Botón Imprimir Planilla Oficial -->
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              class="btn btn-sm btn-primary d-flex align-items-center gap-2 rounded-pill px-3 fw-bold shadow-xs"
              @click="imprimir"
              title="Imprimir planilla ministerial con firmas"
            >
              <PrinterIcon :size="15" />
              <span>Imprimir Planilla</span>
            </button>
          </AnimateIcon>
        </div>
      </div>
    </header>

    <!-- Membrete Ministerial Exclusivo de Impresión / Encabezado Formal -->
    <div class="d-none d-print-block text-center pb-3 mb-3 border-bottom">
      <div class="row align-items-center">
        <div class="col-2 text-start">
          <img :src="'/images/icono_joseIgnacioSanjines.ico'" alt="Escudo" style="width: 55px; height: 55px; object-fit: contain" />
        </div>
        <div class="col-8">
          <h5 class="fw-bold mb-0 text-uppercase">Estado Plurinacional de Bolivia</h5>
          <h6 class="fw-bold mb-0 text-uppercase">Ministerio de Educación • Dirección Departamental de Educación Oruro</h6>
          <small class="d-block text-uppercase fw-semibold">Dirección Distrital de Educación Oruro • U.E. José Ignacio de Sanjinés 1</small>
          <strong class="d-block mt-1">PLANILLA OFICIAL CONSOLIDADA DE ASISTENCIA Y CONTROL DISCIPLINARIO</strong>
          <span class="small font-monospace">Mes: {{ reporteStore.mesActualInfo.nombre }} de {{ reporteStore.gestionSeleccionada }} • Código SIE: 40112</span>
        </div>
        <div class="col-2 text-end">
          <span class="badge border border-dark text-dark">Original Distrital</span>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- 1. KPIS DE LA PLANILLA                                                    -->
    <!-- ========================================================================= -->
    <div class="row g-3 no-print">
      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Días Hábiles</span>
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <CalendarDaysIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-body font-monospace">{{ reporteStore.metricas.diasHabiles }}</div>
            <small class="text-secondary">Jornadas en {{ reporteStore.mesActualInfo.nombre }}</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Puntualidad Promedio</span>
              <div class="stat-icon-badge bg-success bg-opacity-10 text-success">
                <CircleCheckIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-success font-monospace">{{ reporteStore.metricas.puntualidadPromedio }}%</div>
            <small class="text-secondary">Cumplimiento institucional</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Atrasos Acumulados</span>
              <div class="stat-icon-badge bg-warning bg-opacity-10 text-warning">
                <ClockIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-warning font-monospace">{{ reporteStore.metricas.totalMinutosAtraso }} min</div>
            <small class="text-secondary">Minutos a descontar en planilla</small>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-6 col-lg-3">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Licencias Tramitadas</span>
              <div class="stat-icon-badge bg-secondary bg-opacity-10 text-secondary">
                <FileTextIcon :size="18" />
              </div>
            </div>
            <div class="fs-4 fw-bold text-secondary font-monospace">{{ reporteStore.metricas.totalLicencias }}</div>
            <small class="text-secondary">Días justificados por norma</small>
          </div>
        </AnimateIcon>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- 2. TABLA CONSOLIDADA MINISTERIAL DDE ORURO                                -->
    <!-- ========================================================================= -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <!-- Filtros Rápidos (No imprimir) -->
      <div class="p-3 border-bottom d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 no-print">
        <div class="input-group input-group-sm" style="max-width: 380px">
          <span class="input-group-text bg-body-tertiary text-secondary">
            <SearchIcon :size="14" />
          </span>
          <input
            v-model="reporteStore.filtroTexto"
            type="text"
            class="form-control"
            placeholder="Buscar por funcionario, CI o cargo..."
          />
        </div>

        <div class="d-flex align-items-center gap-2">
          <!-- Filtro Tipo Personal -->
          <select v-model="reporteStore.filtroTipoPersonal" class="form-select form-select-sm" style="width: auto">
            <option value="Todos">Todo el personal</option>
            <option value="Docente">Docentes</option>
            <option value="Administrativo">Administrativos</option>
          </select>

          <!-- Filtro Estado Cierre -->
          <select v-model="reporteStore.filtroEstadoCierre" class="form-select form-select-sm" style="width: auto">
            <option value="Todos">Todos los estados</option>
            <option value="Conforme">Conforme</option>
            <option value="Observado">Observado</option>
          </select>
        </div>
      </div>

      <!-- Tabla Consolidada -->
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 28%">Funcionario Escolar</th>
              <th scope="col" style="width: 18%">Cargo Asignado</th>
              <th scope="col" class="text-center" style="width: 14%">Días Asistencia</th>
              <th scope="col" class="text-center" style="width: 14%">Atrasos / Tol.</th>
              <th scope="col" class="text-center" style="width: 10%">Licencias</th>
              <th scope="col" class="text-center" style="width: 8%">Estado</th>
              <th scope="col" class="text-end pe-3 no-print" style="width: 8%">Extracto</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="reporteStore.planillaFiltrada.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary">
                <FileSpreadsheetIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron registros de planilla para este período.</p>
              </td>
            </tr>

            <tr
              v-for="p in reporteStore.planillaFiltrada"
              :key="p.id_personal"
              class="cursor-pointer"
              @click="abrirExtracto(p)"
            >
              <!-- Funcionario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold small flex-shrink-0" style="width: 32px; height: 32px">
                    {{ p.funcionario?.nombres?.charAt(0) || 'F' }}
                  </div>
                  <div class="text-truncate">
                    <span class="d-block fw-bold text-body small text-truncate">
                      {{ p.funcionario?.nombreCompleto }}
                    </span>
                    <small class="text-secondary" style="font-size: 0.72rem">
                      CI: {{ p.funcionario?.ci }} • RDA: {{ p.funcionario?.rda || '—' }} • Ítem: {{ p.funcionario?.item || 'S/I' }}
                    </small>
                  </div>
                </div>
              </td>

              <!-- Cargo Asignado -->
              <td>
                <span class="d-block small fw-semibold text-body">
                  {{ p.funcionario?.nombreCargo }}
                </span>
                <small class="text-secondary" style="font-size: 0.72rem">
                  Carga: {{ p.funcionario?.carga_horaria || 88 }} hrs
                </small>
              </td>

              <!-- Días Asistencia -->
              <td class="text-center">
                <span class="d-block font-monospace fw-bold small text-body">
                  {{ p.dias_asistidos }} / {{ p.dias_habiles }}
                </span>
                <span class="badge bg-success bg-opacity-10 text-success" style="font-size: 0.65rem">
                  {{ p.porcentaje_asistencia }}% Asist.
                </span>
              </td>

              <!-- Atrasos / Tol. -->
              <td class="text-center">
                <span
                  class="d-block font-monospace fw-bold small"
                  :class="p.minutos_atraso_total > 0 ? 'text-danger' : 'text-success'"
                >
                  {{ p.minutos_atraso_total }} min
                </span>
                <small class="text-secondary" style="font-size: 0.7rem">
                  {{ p.tolerancias }} tol.
                </small>
              </td>

              <!-- Licencias -->
              <td class="text-center">
                <span class="font-monospace fw-bold small text-body">
                  {{ p.licencias_autorizadas }} d
                </span>
              </td>

              <!-- Estado -->
              <td class="text-center">
                <span
                  class="badge rounded-pill text-uppercase"
                  :class="p.esConforme ? 'bg-success' : 'bg-warning text-dark'"
                  style="font-size: 0.65rem"
                >
                  {{ p.estado_cierre }}
                </span>
              </td>

              <!-- Extracto -->
              <td class="text-end pe-3 no-print" @click.stop>
                <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    class="btn btn-xs btn-outline-primary rounded-pill px-3"
                    @click="abrirExtracto(p)"
                    title="Ver desglose día a día"
                  >
                    <EyeIcon :size="13" class="me-1" />
                    <span>Días</span>
                  </button>
                </AnimateIcon>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Firmas Institucionales de Planilla en Impresión -->
      <div class="d-none d-print-block p-4 mt-5">
        <div class="row text-center pt-5">
          <div class="col-6">
            <div class="border-top border-dark mx-auto" style="width: 220px"></div>
            <strong class="d-block mt-1 small">{{ firmaSecretaria }}</strong>
            <span class="small text-muted">Secretario(a) General • U.E. Sanjinés 1</span>
          </div>
          <div class="col-6">
            <div class="border-top border-dark mx-auto" style="width: 220px"></div>
            <strong class="d-block mt-1 small">{{ firmaDirectora }}</strong>
            <span class="small text-muted">Directora Institucional • U.E. Sanjinés 1</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- MODAL DE EXTRACTO DETALLADO DÍA A DÍA                                     -->
    <!-- ========================================================================= -->
    <BsModal
      :model-value="Boolean(modalExtractoAbierto && extractoSeleccionado)"
      @update:model-value="!$event && cerrarExtracto()"
      size="lg"
      content-class="rounded-4 border-0 shadow-lg"
    >
      <template v-if="extractoSeleccionado">
        <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
          <div>
            <h5 class="modal-title fw-bold text-body mb-0">Extracto Mensual Detallado de Asistencia</h5>
            <small class="text-secondary">
              {{ extractoSeleccionado.funcionario?.nombreCompleto }} • Mes de {{ reporteStore.mesActualInfo.nombre }} {{ reporteStore.gestionSeleccionada }}
            </small>
          </div>
          <button type="button" class="btn-close" @click="cerrarExtracto"></button>
        </div>

        <div class="modal-body p-4">
          <!-- Resumen Rápido -->
          <div class="row g-2 mb-3 text-center small">
            <div class="col-3 p-2 rounded-3 bg-body-tertiary border">
              <span class="d-block text-secondary">Días Trabajados:</span>
              <strong class="fs-6 text-body">{{ extractoSeleccionado.diasTrabajados }}</strong>
            </div>
            <div class="col-3 p-2 rounded-3 bg-body-tertiary border">
              <span class="d-block text-secondary">Puntualidad:</span>
              <strong class="fs-6 text-success">{{ extractoSeleccionado.porcentaje }}%</strong>
            </div>
            <div class="col-3 p-2 rounded-3 bg-body-tertiary border">
              <span class="d-block text-secondary">Minutos Atraso:</span>
              <strong class="fs-6 text-danger">{{ extractoSeleccionado.minutosAtraso }} min</strong>
            </div>
            <div class="col-3 p-2 rounded-3 bg-body-tertiary border">
              <span class="d-block text-secondary">Licencias:</span>
              <strong class="fs-6 text-primary">{{ extractoSeleccionado.licencias }}</strong>
            </div>
          </div>

          <!-- Tabla de Días -->
          <div class="table-responsive" style="max-height: 380px">
            <table class="table table-sm table-hover align-middle mb-0 font-monospace" style="font-size: 0.78rem">
              <thead class="table-light">
                <tr>
                  <th>Fecha</th>
                  <th>Día</th>
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Atraso</th>
                  <th>Estado</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="d in extractoSeleccionado.dias" :key="d.fecha">
                  <td>{{ d.fecha }}</td>
                  <td class="fw-semibold">{{ d.diaSemana }}</td>
                  <td class="text-success fw-bold">{{ d.horaEntrada || '—' }}</td>
                  <td class="text-primary fw-bold">{{ d.horaSalida || '—' }}</td>
                  <td :class="d.minutosAtraso > 0 ? 'text-danger fw-bold' : 'text-secondary'">
                    {{ d.minutosAtraso > 0 ? `${d.minutosAtraso} m` : '0 m' }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      :class="{
                        'bg-success': d.estado === 'Puntual',
                        'bg-warning text-dark': d.estado === 'Tolerancia',
                        'bg-danger': d.estado === 'Atraso' || d.estado === 'Falta',
                        'bg-primary': d.estado === 'Justificado' || d.estado === 'Licencia',
                        'bg-secondary': d.estado === 'Libre',
                      }"
                      style="font-size: 0.65rem"
                    >
                      {{ d.estado }}
                    </span>
                  </td>
                  <td class="text-truncate" style="max-width: 140px">{{ d.observacion || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
          <button type="button" class="btn btn-sm btn-secondary rounded-pill px-4" @click="cerrarExtracto">
            Cerrar Extracto
          </button>
        </div>
      </template>
    </BsModal>
  </div>
</template>

<style scoped>
.btn-xs {
  font-size: 0.72rem;
  padding: 0.2rem 0.5rem;
}
</style>
