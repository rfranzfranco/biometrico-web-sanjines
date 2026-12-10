<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useInicioStore } from '../stores/inicioStore'
import { biometricoBridgeService } from '../services/biometricoBridgeService'
import DashboardChart from '../components/DashboardChart.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import {
  AnimateIcon,
  SunIcon,
  ClockIcon,
  ShieldCheckIcon,
  FingerprintIcon,
  UsersIcon,
  FileCheckIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  CircleCheckIcon,
  CircleAlertIcon,
  RefreshCwIcon,
  LogInIcon,
  LogOutIcon,
} from '../components/animate-ui/icons'

const router = useRouter()
const authStore = useAuthStore()
const inicioStore = useInicioStore()

const {
  currentPage: paginaPendientes,
  pageSize: tamanoPendientes,
  totalItems: totalPendientesPag,
  totalPages: totalPaginasPendientes,
  paginatedItems: pendientesPaginados,
} = usePagination(() => inicioStore.listasOperativas.pendientesPorMarcar, {
  initialPageSize: 6,
  resetDeps: [() => inicioStore.resumen?.fecha],
})

const {
  currentPage: paginaLicencias,
  pageSize: tamanoLicencias,
  totalItems: totalLicenciasPag,
  totalPages: totalPaginasLicencias,
  paginatedItems: licenciasPaginadas,
} = usePagination(() => inicioStore.listasOperativas.enLicenciaHoy, {
  initialPageSize: 6,
  resetDeps: [() => inicioStore.resumen?.fecha],
})

const {
  currentPage: paginaMarcaciones,
  pageSize: tamanoMarcaciones,
  totalItems: totalMarcacionesPag,
  totalPages: totalPaginasMarcaciones,
  paginatedItems: marcacionesPaginadas,
} = usePagination(() => inicioStore.listasOperativas.ultimasMarcacionesHoy, {
  initialPageSize: 6,
  resetDeps: [() => inicioStore.resumen?.fecha],
})

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const sensorLectorActivo = ref(ES_ENTORNO_TEST)
const sensorVerificado = ref(ES_ENTORNO_TEST)
const panelOperativoRef = ref(null)

async function recargarTodo() {
  const tareas = [inicioStore.cargarResumenInicio()]
  if (!authStore.isDocente && !ES_ENTORNO_TEST) {
    tareas.push(
      biometricoBridgeService
        .consultarEstado()
        .then((estado) => {
          sensorLectorActivo.value = Boolean(estado?.lectorConectado)
          sensorVerificado.value = true
        })
        .catch(() => {
          sensorLectorActivo.value = false
          sensorVerificado.value = true
        }),
    )
  }
  await Promise.all(tareas)
}

onMounted(recargarTodo)

const fechaLarga = computed(() =>
  new Date().toLocaleDateString('es-BO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }),
)

const horaActualizacion = computed(() => {
  if (!inicioStore.ultimaActualizacion) return ''
  return inicioStore.ultimaActualizacion.toLocaleTimeString('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
  })
})

function irA(ruta) {
  router.push(ruta)
}

function irATabOperativa(tab) {
  inicioStore.tabActiva = tab
  panelOperativoRef.value?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
}

function claseBadgeEstado(estado) {
  const e = String(estado || '').toLowerCase()
  if (e === 'puntual' || e === 'aprobada' || e === 'tolerancia') {
    return 'bg-success-subtle text-success-emphasis border border-success-subtle'
  }
  if (e === 'atraso' || e === 'pendiente') {
    return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
  }
  if (e === 'en licencia' || e === 'justificado' || e === 'licencia') {
    return 'bg-info-subtle text-info-emphasis border border-info-subtle'
  }
  if (e === 'falta' || e === 'rechazada') {
    return 'bg-danger-subtle text-danger-emphasis border border-danger-subtle'
  }
  return 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle'
}

// Datos Chart.js — Dona de la jornada de hoy (Institucional)
const datosDonaHoy = computed(() => {
  const r = inicioStore.resumenHoy
  return {
    labels: ['Puntuales', 'Con atraso', 'En licencia', 'Faltan por marcar'],
    datasets: [
      {
        data: [r.puntualesHoy, r.atrasosHoy, r.enLicenciaHoy, r.faltanMarcarHoy],
        backgroundColor: ['#16a34a', '#ca8a04', '#0284c7', '#dc2626'],
        hoverOffset: 4,
      },
    ],
  }
})

const tieneDatosDonaHoy = computed(() => {
  const r = inicioStore.resumenHoy
  return r.puntualesHoy + r.atrasosHoy + r.enLicenciaHoy + r.faltanMarcarHoy > 0
})

// Datos Chart.js — Barras apiladas de los últimos 5 días hábiles (Institucional)
const datosBarrasSemana = computed(() => {
  const serie = inicioStore.serieUltimosDias
  return {
    labels: serie.map((d) => d.etiqueta),
    datasets: [
      {
        label: 'Puntuales',
        data: serie.map((d) => d.puntuales),
        backgroundColor: '#16a34a',
        borderRadius: 4,
      },
      {
        label: 'Con atraso',
        data: serie.map((d) => d.atrasos),
        backgroundColor: '#ca8a04',
        borderRadius: 4,
      },
      {
        label: 'En licencia',
        data: serie.map((d) => d.licencias),
        backgroundColor: '#0284c7',
        borderRadius: 4,
      },
      {
        label: 'Sin registro',
        data: serie.map((d) => d.sinRegistro),
        backgroundColor: '#94a3b8',
        borderRadius: 4,
      },
    ],
  }
})

// Datos Chart.js — Dona de cumplimiento mensual (Docente)
const datosDonaDocente = computed(() => {
  const m = inicioStore.miResumenMes
  return {
    labels: ['Puntuales', 'Con atraso', 'Licencias', 'Faltas'],
    datasets: [
      {
        data: [m.puntuales, m.atrasos, m.licencias, m.faltas],
        backgroundColor: ['#16a34a', '#ca8a04', '#0284c7', '#dc2626'],
        hoverOffset: 4,
      },
    ],
  }
})

const tieneDatosDonaDocente = computed(() => {
  const m = inicioStore.miResumenMes
  return m.puntuales + m.atrasos + m.licencias + m.faltas > 0
})

const pctCoberturaHuella = computed(() => {
  const p = inicioStore.plantel
  return p.totalVigentes > 0 ? Math.round((p.conHuella / p.totalVigentes) * 100) : 0
})

const pctCoberturaHorario = computed(() => {
  const p = inicioStore.plantel
  return p.totalVigentes > 0 ? Math.round((p.conHorario / p.totalVigentes) * 100) : 0
})
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">
    <!-- 0. CABECERA OPERATIVA COMPACTA -->
    <div class="card border shadow-xs rounded-4 bg-body">
      <div class="card-body p-3 p-sm-4">
        <div
          class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3"
        >
          <div class="d-flex align-items-center gap-3">
            <div
              class="rounded-circle bg-white p-2 shadow-xs border flex-shrink-0 d-flex align-items-center justify-content-center"
              style="width: 60px; height: 60px"
            >
              <img
                src="/images/icono_joseIgnacioSanjines.ico"
                alt="Escudo U.E. Sanjinés 1"
                style="width: 44px; height: 44px; object-fit: contain"
              />
            </div>

            <div>
              <h1 class="h4 fw-extrabold text-body mb-1 tracking-tight">
                {{
                  inicioStore.esModoDocente
                    ? 'Mi Resumen de Asistencia'
                    : 'Panel Operativo Diario'
                }}
              </h1>
              <div class="d-flex flex-wrap align-items-center gap-2 text-secondary small">
                <span class="fw-semibold text-body">U.E. José Ignacio de Sanjinés 1</span>
                <span>•</span>
                <span>SIE 81230110</span>
                <span>•</span>
                <span class="text-capitalize">{{ fechaLarga }}</span>
              </div>
              <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
                <span
                  class="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle fw-semibold d-inline-flex align-items-center gap-1"
                >
                  <SunIcon :size="12" />
                  <span>
                    Turno {{ inicioStore.turnoActivo.nombre_turno }}
                    ({{ inicioStore.turnoActivo.hora_entrada }}–{{
                      inicioStore.turnoActivo.hora_salida
                    }}
                    · Tol. {{ inicioStore.turnoActivo.tolerancia_minutos }} min)
                  </span>
                </span>

                <span
                  v-if="!inicioStore.esModoDocente"
                  class="badge rounded-pill border fw-semibold d-inline-flex align-items-center gap-1"
                  :class="
                    sensorLectorActivo
                      ? 'bg-success-subtle text-success-emphasis border-success-subtle'
                      : 'bg-warning-subtle text-warning-emphasis border-warning-subtle'
                  "
                >
                  <ShieldCheckIcon :size="12" />
                  <span>
                    {{
                      sensorLectorActivo
                        ? 'Lector dactilar listo'
                        : sensorVerificado
                          ? 'Sin lector conectado'
                          : 'Verificando lector...'
                    }}
                  </span>
                </span>

                <span v-if="horaActualizacion" class="text-secondary" style="font-size: 0.74rem">
                  Actualizado {{ horaActualizacion }}
                </span>
              </div>
            </div>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
            <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-outline-secondary rounded-3 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2"
                :disabled="inicioStore.cargando"
                @click="recargarTodo"
              >
                <RefreshCwIcon :size="16" :class="{ 'animate-spin': inicioStore.cargando }" />
                <span>Actualizar</span>
              </button>
            </AnimateIcon>

            <AnimateIcon
              v-if="!inicioStore.esModoDocente"
              animate-on-hover
              animate-on-tap
              complete-on-stop
              as-child
            >
              <button
                type="button"
                class="btn btn-primary rounded-3 px-3 py-2 fw-bold d-inline-flex align-items-center gap-2 shadow-xs"
                @click="irA('/kiosco')"
              >
                <FingerprintIcon :size="18" />
                <span>Terminal de Marcación</span>
              </button>
            </AnimateIcon>

            <AnimateIcon v-else animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-primary rounded-3 px-3 py-2 fw-bold d-inline-flex align-items-center gap-2 shadow-xs"
                @click="irA('/justificaciones')"
              >
                <FileCheckIcon :size="18" />
                <span>Solicitar Licencia</span>
              </button>
            </AnimateIcon>
          </div>
        </div>
      </div>
    </div>

    <!-- ESTADO DE ERROR -->
    <div
      v-if="inicioStore.errorMessage"
      class="alert alert-danger rounded-4 d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
      role="alert"
    >
      <div class="d-flex align-items-center gap-2 small fw-medium">
        <CircleAlertIcon :size="18" class="flex-shrink-0" />
        <span>{{ inicioStore.errorMessage }}</span>
      </div>
      <button type="button" class="btn btn-sm btn-outline-danger fw-semibold" @click="recargarTodo">
        Reintentar
      </button>
    </div>

    <!-- ====================================================================== -->
    <!-- VISTA 1: PORTAL DOCENTE (RESUMEN PERSONAL CON RBAC)                    -->
    <!-- ====================================================================== -->
    <template v-if="inicioStore.esModoDocente">
      <!-- 4 KPIs Personales -->
      <div class="row g-3">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Mi Jornada Hoy
                </span>
                <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                  <CalendarCheckIcon :size="18" />
                </div>
              </div>
              <div class="mb-2">
                <span
                  class="badge rounded-pill fw-semibold px-3 py-1"
                  :class="claseBadgeEstado(inicioStore.miJornadaHoy.estadoHoy)"
                >
                  {{ inicioStore.miJornadaHoy.estadoHoy }}
                </span>
              </div>
              <small class="text-secondary d-block">
                <template v-if="inicioStore.miJornadaHoy.entrada">
                  Entrada {{ inicioStore.miJornadaHoy.entrada.hora }}
                  <span v-if="inicioStore.miJornadaHoy.salida">
                    · Salida {{ inicioStore.miJornadaHoy.salida.hora }}
                  </span>
                </template>
                <template v-else-if="inicioStore.miHorarioHoy.esLaboral">
                  Horario: {{ inicioStore.miHorarioHoy.horaEntrada }}–{{
                    inicioStore.miHorarioHoy.horaSalida
                  }}
                </template>
                <template v-else>Sin programación registrada para hoy</template>
              </small>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Asistencia ({{ inicioStore.miResumenMes.nombreMes || 'Mes Actual' }})
                </span>
                <div class="stat-icon-badge bg-success bg-opacity-10 text-success">
                  <CircleCheckIcon :size="18" />
                </div>
              </div>
              <div class="fs-3 fw-extrabold text-success font-monospace lh-1 mb-1">
                {{ inicioStore.miResumenMes.porcentaje }}%
              </div>
              <small class="text-secondary">
                {{ inicioStore.miResumenMes.diasAsistidos }} asistidos de
                {{ inicioStore.miResumenMes.diasProgramados }} programados
              </small>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Atrasos del Mes
                </span>
                <div class="stat-icon-badge bg-warning bg-opacity-10 text-warning">
                  <ClockIcon :size="18" />
                </div>
              </div>
              <div class="fs-3 fw-extrabold text-body font-monospace lh-1 mb-1">
                {{ inicioStore.miResumenMes.atrasos }}
              </div>
              <small class="text-secondary">
                {{ inicioStore.miResumenMes.minutosAtraso }} minutos acumulados
              </small>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Mis Justificaciones
                </span>
                <div class="stat-icon-badge bg-info bg-opacity-10 text-info">
                  <FileCheckIcon :size="18" />
                </div>
              </div>
              <div class="fs-3 fw-extrabold text-body font-monospace lh-1 mb-1">
                {{ inicioStore.misJustificaciones.pendientes }}
                <span class="fs-6 fw-normal text-secondary">pendiente(s)</span>
              </div>
              <small class="text-secondary">
                {{ inicioStore.misJustificaciones.aprobadas }} aprobadas ·
                {{ inicioStore.misJustificaciones.total }} totales
              </small>
            </div>
          </div>
        </div>
      </div>

      <!-- Gráfico Mensual + Listas Personales -->
      <div class="row g-3">
        <div class="col-12 col-lg-5">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4 d-flex flex-column">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <h2 class="h6 fw-extrabold text-body mb-0">
                    Mi cumplimiento — {{ inicioStore.miResumenMes.nombreMes || 'Mes en curso' }}
                  </h2>
                  <small class="text-secondary">Distribución de días hábiles registrados</small>
                </div>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none fw-semibold p-0"
                  @click="irA('/asistencia')"
                >
                  Ver extracto
                </button>
              </div>

              <DashboardChart
                v-if="tieneDatosDonaDocente"
                type="doughnut"
                :data="datosDonaDocente"
                :height="240"
                :texto-centro="`${inicioStore.miResumenMes.porcentaje}%`"
                subtitulo-centro="cumplimiento"
                aria-label="Distribución mensual de cumplimiento docente"
              />
              <div
                v-else
                class="flex-grow-1 d-flex flex-column align-items-center justify-content-center text-center py-5 text-secondary small"
              >
                <CalendarCheckIcon :size="28" class="mb-2 opacity-50" />
                <span>Aún no hay jornadas computadas en este mes.</span>
              </div>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-7 d-flex flex-column gap-3">
          <!-- Últimas marcaciones personales -->
          <div class="card border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <h2 class="h6 fw-extrabold text-body mb-0">Mis últimas marcaciones</h2>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none fw-semibold p-0"
                  @click="irA('/horarios')"
                >
                  Consultar mi horario
                </button>
              </div>

              <div v-if="inicioStore.misUltimasMarcaciones.length === 0" class="text-secondary small py-3 text-center">
                No tiene marcaciones registradas recientemente.
              </div>
              <div v-else class="table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead>
                    <tr class="text-secondary small">
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Hora</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="m in inicioStore.misUltimasMarcaciones" :key="m.id_asistencia">
                      <td class="font-monospace small">{{ m.fecha }}</td>
                      <td class="small fw-semibold">{{ m.tipo_marca }}</td>
                      <td class="font-monospace small">{{ m.hora }}</td>
                      <td>
                        <span class="badge rounded-pill" :class="claseBadgeEstado(m.estado_asistencia)">
                          {{ m.estado_asistencia }}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Solicitudes recientes de licencia del docente -->
          <div class="card border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <h2 class="h6 fw-extrabold text-body mb-0">Mis solicitudes de licencia</h2>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none fw-semibold p-0"
                  @click="irA('/justificaciones')"
                >
                  Gestionar
                </button>
              </div>

              <div
                v-if="inicioStore.misJustificaciones.recientes.length === 0"
                class="text-secondary small py-2 text-center"
              >
                No tiene solicitudes de licencia registradas.
              </div>
              <div v-else class="d-flex flex-column gap-2">
                <div
                  v-for="sol in inicioStore.misJustificaciones.recientes"
                  :key="sol.id_justificacion"
                  class="d-flex align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 bg-body-tertiary border"
                >
                  <div class="small">
                    <span class="fw-bold text-body d-block">{{ sol.tipo_licencia }}</span>
                    <span class="text-secondary">
                      {{ sol.fecha_inicio }} al {{ sol.fecha_fin }} ({{ sol.dias_solicitados }} día(s))
                    </span>
                  </div>
                  <span class="badge rounded-pill flex-shrink-0" :class="claseBadgeEstado(sol.estado)">
                    {{ sol.estado }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ====================================================================== -->
    <!-- VISTA 2: TABLERO INSTITUCIONAL (ADMIN / DIRECTORA / SECRETARIA)        -->
    <!-- ====================================================================== -->
    <template v-else>
      <!-- Aviso honesto en día no hábil -->
      <div
        v-if="inicioStore.resumen && !inicioStore.esDiaHabil"
        class="alert alert-info rounded-4 d-flex align-items-center gap-2 small mb-0"
        role="status"
      >
        <CalendarCheckIcon :size="18" class="flex-shrink-0" />
        <span>
          <strong>Jornada no hábil ({{ inicioStore.resumen.diaSemana }}):</strong>
          no existe personal con horario programado para hoy. Los gráficos de tendencia semanal y las
          solicitudes de justificación continúan actualizados.
        </span>
      </div>

      <!-- 1. FILA DE 4 INDICADORES CLAVE DEL DÍA -->
      <div class="row g-3">
        <!-- KPI 1: Asistencias Marcadas Hoy -->
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4 d-flex flex-column">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Asistencias Marcadas Hoy
                </span>
                <div class="stat-icon-badge bg-success bg-opacity-10 text-success">
                  <CircleCheckIcon :size="18" />
                </div>
              </div>
              <div class="d-flex align-items-baseline gap-2 mb-1">
                <span class="fs-3 fw-extrabold text-body font-monospace lh-1">
                  {{ inicioStore.resumenHoy.asistieronHoy }}
                </span>
                <span class="small text-secondary fw-semibold">
                  / {{ inicioStore.resumenHoy.esperadosEfectivos }} esperados
                </span>
              </div>
              <div class="progress mb-2" style="height: 6px" aria-label="Porcentaje de asistencia hoy">
                <div
                  class="progress-bar bg-success"
                  role="progressbar"
                  :style="{ width: `${inicioStore.resumenHoy.porcentajeAsistencia}%` }"
                ></div>
              </div>
              <small class="text-secondary mt-auto">
                {{ inicioStore.resumenHoy.puntualesHoy }} puntuales ·
                {{ inicioStore.resumenHoy.atrasosHoy }} atrasos ·
                {{ inicioStore.resumenHoy.salidasHoy }} salidas
              </small>
            </div>
          </div>
        </div>

        <!-- KPI 2: Faltan por Marcar -->
        <div class="col-12 col-sm-6 col-xl-3">
          <div
            class="card h-100 border shadow-xs rounded-4 bg-body card-hover"
            role="button"
            tabindex="0"
            @click="irATabOperativa('pendientes')"
            @keydown.enter="irATabOperativa('pendientes')"
          >
            <div class="card-body p-3 px-4 d-flex flex-column">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Faltan por Marcar
                </span>
                <div
                  class="stat-icon-badge"
                  :class="
                    inicioStore.resumenHoy.faltanMarcarHoy > 0
                      ? 'bg-danger bg-opacity-10 text-danger'
                      : 'bg-success bg-opacity-10 text-success'
                  "
                >
                  <ClockIcon :size="18" />
                </div>
              </div>
              <div
                class="fs-3 fw-extrabold font-monospace lh-1 mb-2"
                :class="
                  inicioStore.resumenHoy.faltanMarcarHoy > 0 ? 'text-danger' : 'text-success'
                "
              >
                {{ inicioStore.resumenHoy.faltanMarcarHoy }}
              </div>
              <small class="text-secondary mt-auto">
                {{
                  !inicioStore.esDiaHabil
                    ? 'Sin jornada programada hoy'
                    : inicioStore.resumenHoy.faltanMarcarHoy > 0
                      ? 'Programados hoy sin entrada registrada'
                      : 'Todo el personal esperado ya marcó'
                }}
              </small>
            </div>
          </div>
        </div>

        <!-- KPI 3: En Licencia Hoy -->
        <div class="col-12 col-sm-6 col-xl-3">
          <div
            class="card h-100 border shadow-xs rounded-4 bg-body card-hover"
            role="button"
            tabindex="0"
            @click="irATabOperativa('licencias')"
            @keydown.enter="irATabOperativa('licencias')"
          >
            <div class="card-body p-3 px-4 d-flex flex-column">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  En Licencia Hoy
                </span>
                <div class="stat-icon-badge bg-info bg-opacity-10 text-info">
                  <UsersIcon :size="18" />
                </div>
              </div>
              <div class="fs-3 fw-extrabold text-info font-monospace lh-1 mb-2">
                {{ inicioStore.resumenHoy.enLicenciaHoy }}
              </div>
              <small class="text-secondary mt-auto">
                Personal ausente justificado · {{ inicioStore.justificaciones.solicitadasMes }}
                solicitud(es) este mes
              </small>
            </div>
          </div>
        </div>

        <!-- KPI 4: Justificaciones Pendientes -->
        <div class="col-12 col-sm-6 col-xl-3">
          <div
            class="card h-100 border shadow-xs rounded-4 bg-body card-hover"
            role="button"
            tabindex="0"
            @click="irA('/justificaciones')"
            @keydown.enter="irA('/justificaciones')"
          >
            <div class="card-body p-3 px-4 d-flex flex-column">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="text-secondary text-uppercase fw-bold" style="font-size: 0.7rem">
                  Justificaciones Pendientes
                </span>
                <div
                  class="stat-icon-badge"
                  :class="
                    inicioStore.justificaciones.pendientes > 0
                      ? 'bg-warning bg-opacity-10 text-warning'
                      : 'bg-secondary bg-opacity-10 text-secondary'
                  "
                >
                  <FileCheckIcon :size="18" />
                </div>
              </div>
              <div
                class="fs-3 fw-extrabold font-monospace lh-1 mb-2"
                :class="
                  inicioStore.justificaciones.pendientes > 0 ? 'text-warning' : 'text-body'
                "
              >
                {{ inicioStore.justificaciones.pendientes }}
              </div>
              <div class="mt-auto d-flex align-items-center justify-content-between small">
                <span class="text-secondary">
                  {{
                    inicioStore.justificaciones.pendientes > 0
                      ? authStore.isDirectora
                        ? 'Esperan tu dictamen'
                        : 'En revisión directiva'
                      : 'Sin solicitudes pendientes'
                  }}
                </span>
                <ArrowRightIcon :size="14" class="text-primary flex-shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. SECCIÓN ANALÍTICA (2 GRÁFICOS MODULARES CHART.JS) -->
      <div class="row g-3">
        <div class="col-12 col-lg-5">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4 d-flex flex-column">
              <div class="mb-3">
                <h2 class="h6 fw-extrabold text-body mb-0">Estado de la jornada de hoy</h2>
                <small class="text-secondary">
                  Distribución del personal programado ({{ inicioStore.resumenHoy.programadosHoy }}
                  en turno)
                </small>
              </div>

              <DashboardChart
                v-if="tieneDatosDonaHoy"
                type="doughnut"
                :data="datosDonaHoy"
                :height="245"
                :texto-centro="`${inicioStore.resumenHoy.porcentajeAsistencia}%`"
                subtitulo-centro="asistencia"
                aria-label="Gráfico circular del estado de asistencia de la jornada de hoy"
              />
              <div
                v-else
                class="flex-grow-1 d-flex flex-column align-items-center justify-content-center text-center py-5 text-secondary small"
              >
                <CalendarCheckIcon :size="28" class="mb-2 opacity-50" />
                <span>Sin personal programado para el día de hoy.</span>
              </div>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-7">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4 d-flex flex-column">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <h2 class="h6 fw-extrabold text-body mb-0">
                    Asistencia de los últimos 5 días hábiles
                  </h2>
                  <small class="text-secondary">
                    Evolución diaria de puntualidad, atrasos, licencias y ausencias sin marca
                  </small>
                </div>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none fw-semibold p-0"
                  @click="irA('/asistencia')"
                >
                  Ir a planillas
                </button>
              </div>

              <DashboardChart
                v-if="inicioStore.serieUltimosDias.length > 0"
                type="bar"
                :data="datosBarrasSemana"
                :height="245"
                aria-label="Gráfico de barras apiladas de asistencia en los últimos cinco días hábiles"
              />
              <div
                v-else
                class="flex-grow-1 d-flex align-items-center justify-content-center py-5 text-secondary small"
              >
                No existen registros recientes para graficar.
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. PANEL OPERATIVO ACCIONABLE (PESTAÑAS + ATENCIÓN DIRECTIVA Y PLANTEL) -->
      <div ref="panelOperativoRef" class="row g-3">
        <!-- Columna izquierda: Listas diarias en pestañas -->
        <div class="col-12 col-lg-7">
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4 d-flex flex-column">
              <div
                class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom"
              >
                <div class="nav nav-pills gap-1" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    class="btn btn-sm rounded-pill fw-semibold px-3"
                    :class="
                      inicioStore.tabActiva === 'pendientes'
                        ? 'btn-primary'
                        : 'btn-outline-secondary'
                    "
                    @click="inicioStore.tabActiva = 'pendientes'"
                  >
                    Faltan por marcar ({{ inicioStore.listasOperativas.pendientesPorMarcar.length }})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="btn btn-sm rounded-pill fw-semibold px-3"
                    :class="
                      inicioStore.tabActiva === 'licencias'
                        ? 'btn-primary'
                        : 'btn-outline-secondary'
                    "
                    @click="inicioStore.tabActiva = 'licencias'"
                  >
                    En licencia hoy ({{ inicioStore.listasOperativas.enLicenciaHoy.length }})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    class="btn btn-sm rounded-pill fw-semibold px-3"
                    :class="
                      inicioStore.tabActiva === 'marcaciones'
                        ? 'btn-primary'
                        : 'btn-outline-secondary'
                    "
                    @click="inicioStore.tabActiva = 'marcaciones'"
                  >
                    Últimas marcaciones ({{
                      inicioStore.listasOperativas.ultimasMarcacionesHoy.length
                    }})
                  </button>
                </div>

                <button
                  type="button"
                  class="btn btn-sm btn-link text-decoration-none fw-semibold p-0"
                  @click="irA('/dashboard')"
                >
                  Monitoreo en vivo
                </button>
              </div>

              <!-- Tab 1: Faltan por marcar -->
              <div v-if="inicioStore.tabActiva === 'pendientes'" class="flex-grow-1">
                <div
                  v-if="inicioStore.listasOperativas.pendientesPorMarcar.length === 0"
                  class="text-center text-secondary small py-5"
                >
                  <CircleCheckIcon :size="26" class="text-success mb-2 opacity-75" />
                  <p class="mb-0">
                    {{
                      inicioStore.esDiaHabil
                        ? 'No quedan funcionarios pendientes de marcación hoy.'
                        : 'Hoy no existen horarios laborales programados.'
                    }}
                  </p>
                </div>

                <div v-else class="d-flex flex-column justify-content-between">
                  <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                      <thead>
                        <tr class="text-secondary small">
                          <th>Funcionario</th>
                          <th>Ingreso Oficial</th>
                          <th class="text-end">Huella</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="p in pendientesPaginados"
                          :key="p.id_personal"
                        >
                          <td>
                            <div class="d-flex align-items-center gap-2">
                              <span
                                class="rounded-circle bg-primary bg-opacity-10 text-primary fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0"
                                style="width: 30px; height: 30px; font-size: 0.72rem"
                              >
                                {{ p.iniciales }}
                              </span>
                              <div class="lh-sm">
                                <span class="d-block small fw-bold text-body">
                                  {{ p.nombreCompleto }}
                                </span>
                                <small class="text-secondary">{{ p.cargo }}</small>
                              </div>
                            </div>
                          </td>
                          <td class="font-monospace small">{{ p.hora_entrada_oficial }}</td>
                          <td class="text-end">
                            <span
                              class="badge rounded-pill"
                              :class="
                                p.tiene_huella
                                  ? 'bg-success-subtle text-success-emphasis border border-success-subtle'
                                  : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
                              "
                            >
                              {{ p.tiene_huella ? 'Enrolada' : 'Sin huella' }}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <TablePagination
                    v-model:current-page="paginaPendientes"
                    v-model:page-size="tamanoPendientes"
                    :total-pages="totalPaginasPendientes"
                    :total-items="totalPendientesPag"
                    compact
                    item-label="funcionarios"
                    aria-label="Paginación de funcionarios pendientes por marcar"
                  />
                </div>
              </div>

              <!-- Tab 2: En licencia hoy -->
              <div v-else-if="inicioStore.tabActiva === 'licencias'" class="flex-grow-1">
                <div
                  v-if="inicioStore.listasOperativas.enLicenciaHoy.length === 0"
                  class="text-center text-secondary small py-5"
                >
                  <p class="mb-0">No hay funcionarios con licencia aprobada para la fecha de hoy.</p>
                </div>

                <div v-else class="d-flex flex-column justify-content-between">
                  <div class="d-flex flex-column gap-2">
                    <div
                      v-for="lic in licenciasPaginadas"
                      :key="lic.id_justificacion"
                      class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 bg-body-tertiary border"
                    >
                      <div class="d-flex align-items-center gap-2">
                        <span
                          class="rounded-circle bg-info bg-opacity-10 text-info fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0"
                          style="width: 32px; height: 32px; font-size: 0.74rem"
                        >
                          {{ lic.iniciales }}
                        </span>
                        <div class="lh-sm">
                          <span class="d-block small fw-bold text-body">{{ lic.nombreCompleto }}</span>
                          <small class="text-secondary">
                            {{ lic.cargo }} · {{ lic.tipo_licencia }} ({{ lic.fecha_inicio }} al
                            {{ lic.fecha_fin }})
                          </small>
                        </div>
                      </div>
                      <span class="badge rounded-pill bg-info-subtle text-info-emphasis border border-info-subtle">
                        {{ lic.dias_solicitados }} día(s)
                      </span>
                    </div>
                  </div>
                  <TablePagination
                    v-model:current-page="paginaLicencias"
                    v-model:page-size="tamanoLicencias"
                    :total-pages="totalPaginasLicencias"
                    :total-items="totalLicenciasPag"
                    compact
                    item-label="licencias"
                    aria-label="Paginación de personal en licencia hoy"
                  />
                </div>
              </div>

              <!-- Tab 3: Últimas marcaciones -->
              <div v-else class="flex-grow-1">
                <div
                  v-if="inicioStore.listasOperativas.ultimasMarcacionesHoy.length === 0"
                  class="text-center text-secondary small py-5"
                >
                  <p class="mb-0">Todavía no se registraron marcaciones biométricas hoy.</p>
                </div>

                <div v-else class="d-flex flex-column justify-content-between">
                  <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                      <thead>
                        <tr class="text-secondary small">
                          <th>Funcionario</th>
                          <th>Marca</th>
                          <th>Hora</th>
                          <th class="text-end">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="m in marcacionesPaginadas"
                          :key="m.id_asistencia"
                        >
                          <td>
                            <span class="d-block small fw-bold text-body">
                              {{ m.nombre_funcionario }}
                            </span>
                            <small class="text-secondary">{{ m.cargo }}</small>
                          </td>
                          <td class="small">
                            <span class="d-inline-flex align-items-center gap-1 fw-semibold">
                              <component
                                :is="m.tipo_marca === 'Entrada' ? LogInIcon : LogOutIcon"
                                :size="13"
                              />
                              {{ m.tipo_marca }}
                            </span>
                          </td>
                          <td class="font-monospace small">{{ m.hora }}</td>
                          <td class="text-end">
                            <span
                              class="badge rounded-pill"
                              :class="claseBadgeEstado(m.estado_asistencia)"
                            >
                              {{ m.estado_asistencia }}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <TablePagination
                    v-model:current-page="paginaMarcaciones"
                    v-model:page-size="tamanoMarcaciones"
                    :total-pages="totalPaginasMarcaciones"
                    :total-items="totalMarcacionesPag"
                    compact
                    item-label="marcaciones"
                    aria-label="Paginación de últimas marcaciones hoy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Columna derecha: Solicitudes pendientes + Salud operativa del plantel -->
        <div class="col-12 col-lg-5 d-flex flex-column gap-3">
          <!-- Bloque A: Justificaciones pendientes -->
          <div class="card border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <h2 class="h6 fw-extrabold text-body mb-0">Justificaciones por atender</h2>
                  <small class="text-secondary">Solicitudes en estado pendiente</small>
                </div>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold"
                  @click="irA('/justificaciones')"
                >
                  {{ authStore.isDirectora ? 'Dictaminar' : 'Revisar' }}
                </button>
              </div>

              <div
                v-if="inicioStore.listasOperativas.justificacionesPendientes.length === 0"
                class="text-center text-secondary small py-3"
              >
                No hay solicitudes pendientes de revisión.
              </div>

              <div v-else class="d-flex flex-column gap-2">
                <div
                  v-for="sol in inicioStore.listasOperativas.justificacionesPendientes.slice(0, 4)"
                  :key="sol.id_justificacion"
                  class="d-flex align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 bg-body-tertiary border"
                >
                  <div class="lh-sm">
                    <span class="d-block small fw-bold text-body">{{ sol.nombreCompleto }}</span>
                    <small class="text-secondary">
                      {{ sol.tipo_licencia }} · {{ sol.fecha_inicio }} ({{ sol.dias_solicitados }} d)
                    </small>
                  </div>
                  <span
                    class="badge rounded-pill flex-shrink-0 bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                  >
                    Pendiente
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Bloque B: Cobertura del plantel (huellas y horarios) -->
          <div class="card border shadow-xs rounded-4 bg-body">
            <div class="card-body p-4 d-flex flex-column gap-3">
              <div class="d-flex align-items-center justify-content-between">
                <div>
                  <h2 class="h6 fw-extrabold text-body mb-0">Estado del plantel vigente</h2>
                  <small class="text-secondary">
                    {{ inicioStore.plantel.totalActivos }} activos ·
                    {{ inicioStore.plantel.totalEnLicencia }} en licencia
                  </small>
                </div>
                <span class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">
                  {{ inicioStore.plantel.totalVigentes }} total
                </span>
              </div>

              <!-- Cobertura biométrica -->
              <div>
                <div class="d-flex align-items-center justify-content-between small mb-1">
                  <span class="fw-semibold text-body">Personal con huella registrada</span>
                  <span class="font-monospace text-secondary">
                    {{ inicioStore.plantel.conHuella }}/{{ inicioStore.plantel.totalVigentes }}
                    ({{ pctCoberturaHuella }}%)
                  </span>
                </div>
                <div class="progress" style="height: 6px">
                  <div
                    class="progress-bar bg-primary"
                    role="progressbar"
                    :style="{ width: `${pctCoberturaHuella}%` }"
                  ></div>
                </div>
                <div
                  v-if="inicioStore.plantel.sinHuella > 0"
                  class="d-flex align-items-center justify-content-between mt-1"
                >
                  <small class="text-secondary">
                    {{ inicioStore.plantel.sinHuella }} funcionario(s) sin enrolar
                  </small>
                  <button
                    type="button"
                    class="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                    @click="irA('/personal')"
                  >
                    Completar en Personal
                  </button>
                </div>
              </div>

              <!-- Cobertura de horarios -->
              <div>
                <div class="d-flex align-items-center justify-content-between small mb-1">
                  <span class="fw-semibold text-body">Personal con horario asignado</span>
                  <span class="font-monospace text-secondary">
                    {{ inicioStore.plantel.conHorario }}/{{ inicioStore.plantel.totalVigentes }}
                    ({{ pctCoberturaHorario }}%)
                  </span>
                </div>
                <div class="progress" style="height: 6px">
                  <div
                    class="progress-bar bg-success"
                    role="progressbar"
                    :style="{ width: `${pctCoberturaHorario}%` }"
                  ></div>
                </div>
                <div
                  v-if="inicioStore.plantel.sinHorario > 0"
                  class="d-flex align-items-center justify-content-between mt-1"
                >
                  <small class="text-secondary">
                    {{ inicioStore.plantel.sinHorario }} funcionario(s) sin horario
                  </small>
                  <button
                    type="button"
                    class="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                    @click="irA('/horarios')"
                  >
                    Asignar en Horarios
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
