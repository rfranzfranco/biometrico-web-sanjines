<script setup>
import BsModal from '../components/BsModal.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import { useToast } from '../composables/useToast'
import { ref, computed, onMounted } from 'vue'
import { useHorarioStore } from '../stores/horarioStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  ClockCheckIcon,
  ClockIcon,
  CoffeeIcon,
  InfoIcon,
  LayersIcon,
  PencilLineIcon,
  SaveIcon,
  SearchIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  XIcon,
} from '../components/animate-ui/icons'

const horarioStore = useHorarioStore()
const authStore = useAuthStore()

const {
  currentPage: paginaDirectorio,
  pageSize: tamanoDirectorio,
  totalItems: totalDirectorioPaginado,
  totalPages: totalPaginasDirectorio,
  paginatedItems: personalDirectorioPaginado,
} = usePagination(() => horarioStore.personalFiltrado, {
  initialPageSize: 8,
  resetDeps: [() => horarioStore.filtroTexto, () => horarioStore.filtroEstado],
})

// Modales reactivos
const modalGuardarAbierto = ref(false)
const modalMasivoAbierto = ref(false)
const modalTurnosAbierto = ref(false)

// Formulario de configuración de tolerancia por turno (solo Administrador)
const formTurnos = ref([])
const errorTurno = ref('')

const { mostrarToast } = useToast()

async function cargarInicial() {
  const idPersonalForzado = authStore.isDocente ? authStore.user?.id_personal || 4 : null
  await horarioStore.inicializar(idPersonalForzado, { soloPropio: authStore.isDocente })
}

onMounted(async () => {
  await cargarInicial()
})

function cerrarModales() {
  modalGuardarAbierto.value = false
  modalMasivoAbierto.value = false
  modalTurnosAbierto.value = false
  errorTurno.value = ''
}

// Permisos de edición por rol (Directora y Docente están en modo solo lectura)
const esModoLectura = computed(() => {
  return authStore.isDocente || authStore.isDirectora
})

// La U.E. José Ignacio de Sanjinés 1 opera actualmente solo en Turno Mañana
// (se mantiene soporte de Turno Tarde en modelo/API para escalabilidad futura)
const turnosVisibles = computed(() => {
  const filtrados = horarioStore.turnos.filter((t) => !t.esTarde())
  return filtrados.length > 0 ? filtrados : horarioStore.turnos
})

const turnoActual = computed(() => {
  const actual = horarioStore.turnoActual
  if (actual && !actual.esTarde()) return actual
  return turnosVisibles.value[0] || actual
})
const esTurnoTarde = computed(() => turnoActual.value?.esTarde() || false)
const toleranciaActual = computed(() => turnoActual.value?.tolerancia_minutos ?? 5)

const textoCargaHorariaSeleccionado = computed(() => {
  const f = horarioStore.funcionarioSeleccionado
  if (!f) return 'S/D'
  if (f.carga_horaria !== null && f.carga_horaria !== undefined && f.carga_horaria !== '') {
    return `${f.carga_horaria} hrs/mes`
  }
  return f.tipo === 'Administrativo' ? 'No aplica (Administrativo)' : 'Sin carga asignada'
})

function onCambiarPresetDia(dia, valor) {
  if (valor === 'libre') {
    dia.esLaboral = false
  } else {
    if (turnoActual.value) {
      dia.idTurno = turnoActual.value.id_turno
      dia.nombreTurno = turnoActual.value.nombre_turno
      dia.toleranciaMinutos = turnoActual.value.tolerancia_minutos
    }
    dia.aplicarPreset(valor, horarioStore.duracionRecreo)
  }
}

function onToggleLaboral(dia) {
  if (dia.esLaboral) {
    if (turnoActual.value) {
      dia.idTurno = turnoActual.value.id_turno
      dia.nombreTurno = turnoActual.value.nombre_turno
      dia.toleranciaMinutos = turnoActual.value.tolerancia_minutos
    }
    if (dia.horaEntrada === dia.horaSalida || !dia.horaEntrada || dia.tieneIncongruencia) {
      dia.aplicarPreset(esTurnoTarde.value ? 'completo_tarde' : 'completo', horarioStore.duracionRecreo)
    }
  }
}

function abrirModalTurnos() {
  if (!authStore.isAdmin) return
  errorTurno.value = ''
  formTurnos.value = turnosVisibles.value.map((t) => ({
    id_turno: t.id_turno,
    nombre_turno: t.nombre_turno,
    tolerancia_minutos: t.tolerancia_minutos,
    hora_inicio_defecto: t.hora_inicio_defecto,
    hora_fin_defecto: t.hora_fin_defecto,
  }))
  modalTurnosAbierto.value = true
}

async function guardarConfiguracionTurnos() {
  errorTurno.value = ''
  for (const t of formTurnos.value) {
    const tol = Number(t.tolerancia_minutos)
    if (!Number.isInteger(tol) || tol < 0 || tol > 60) {
      errorTurno.value = `La tolerancia del turno ${t.nombre_turno} debe estar entre 0 y 60 minutos.`
      return
    }
  }

  for (const t of formTurnos.value) {
    const original = horarioStore.turnos.find((x) => Number(x.id_turno) === Number(t.id_turno))
    if (original && Number(original.tolerancia_minutos) === Number(t.tolerancia_minutos)) {
      continue
    }
    const res = await horarioStore.actualizarTurno(t.id_turno, {
      tolerancia_minutos: Number(t.tolerancia_minutos),
    })
    if (!res.success) {
      errorTurno.value = res.error || 'No se pudo actualizar la tolerancia del turno.'
      return
    }
  }

  mostrarToast('Tolerancia reglamentaria actualizada correctamente.')
  cerrarModales()
}

function solicitarGuardar() {
  if (esModoLectura.value) return
  if (horarioStore.hayIncongruencias) {
    mostrarToast('Corrija las incongruencias horarias antes de guardar.', 'error')
    return
  }
  modalGuardarAbierto.value = true
}

async function confirmarGuardar() {
  const eraModificacion = horarioStore.esModificacion
  modalGuardarAbierto.value = false
  const res = await horarioStore.guardarHorario()
  if (res.success) {
    mostrarToast(
      eraModificacion
        ? 'Horario semanal actualizado correctamente.'
        : 'Horario semanal asignado satisfactoriamente.',
      'success',
    )
  } else {
    mostrarToast(res.error || 'Ocurrió un error al guardar.', 'error')
  }
}

function solicitarAsignacionMasiva() {
  if (esModoLectura.value) return
  if (horarioStore.hayIncongruencias) {
    mostrarToast('Corrija las incongruencias horarias antes de proceder.', 'error')
    return
  }
  modalMasivoAbierto.value = true
}

async function confirmarAsignacionMasiva() {
  modalMasivoAbierto.value = false
  const res = await horarioStore.asignarMasivo()
  if (res.success) {
    mostrarToast(
      `Horario asignado masivamente a ${res.totalAfectados ?? horarioStore.totalPersonal} funcionario(s).`,
      'success',
    )
  } else {
    mostrarToast(res.error || 'No se pudo completar la asignación masiva.', 'error')
  }
}

function obtenerColorAvatar(id) {
  const colores = [
    '#1e3a8a',
    '#4f46e5',
    '#0284c7',
    '#16a34a',
    '#d97706',
  ]
  return colores[(Number(id || 1) - 1) % colores.length] || '#1e3a8a'
}
</script>

<template>
  <div class="d-flex flex-column gap-3 select-none">

    <!-- ENCABEZADO INSTITUCIONAL UNIFICADO                                        -->
    <header class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body">
      <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <ClockIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">
                Gestión Escolar
              </span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">
                Gestión {{ horarioStore.gestionActual }}
              </span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight text-body mb-1">
              {{ authStore.isDocente ? 'Consulta de Horarios y Turnos' : 'Asignación de Horarios y Turnos' }}
            </h1>
            <p class="text-secondary small mb-0">
              Programación semanal por día: control de turnos y tolerancia reglamentaria al ingreso ({{ toleranciaActual }} min).
            </p>
          </div>
        </div>

        <!-- Etiqueta de Modo Operativo / Rol + Configuración de Tolerancia (Admin) -->
        <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
          <AnimateIcon v-if="authStore.isAdmin" animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-2 rounded-3 px-3 py-2 fw-semibold shadow-xs"
              :disabled="horarioStore.isLoading || horarioStore.turnos.length === 0"
              @click="abrirModalTurnos"
              title="Ajustar los minutos de tolerancia reglamentaria por turno"
            >
              <ClockIcon :size="15" />
              <span>Tolerancia ({{ toleranciaActual }} min)</span>
            </button>
          </AnimateIcon>

          <div
            v-if="authStore.isDocente"
            class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-info bg-opacity-10 text-info border border-info border-opacity-25 small fw-semibold"
          >
            <InfoIcon :size="15" animate-on-view />
            <span>Portal de Consulta Docente: Horario Semanal</span>
          </div>
          <div
            v-else-if="authStore.isDirectora"
            class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25 small fw-semibold"
          >
            <ShieldCheckIcon :size="15" animate-on-view />
            <span>Modo de Supervisión (Solo Lectura)</span>
          </div>
          <div
            v-else
            class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3 bg-success bg-opacity-10 text-success border border-success border-opacity-25 small fw-semibold"
          >
            <ClockCheckIcon :size="15" animate-on-view />
            <span>Operación Activa: Asignación Semanal</span>
          </div>
        </div>
      </div>
    </header>

    <!-- ALERTA DE ERROR DE CONEXIÓN                                               -->
    <div
      v-if="horarioStore.errorMessage"
      class="alert alert-danger rounded-4 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-0"
      role="alert"
    >
      <span class="small fw-semibold">{{ horarioStore.errorMessage }}</span>
      <button
        type="button"
        class="btn btn-sm btn-outline-danger rounded-pill px-3 align-self-start align-self-sm-center"
        @click="cargarInicial"
      >
        Reintentar conexión
      </button>
    </div>

    <!-- CONTENIDO PRINCIPAL: DIRECTORIO LATERAL (310px) + MATRIZ COMPACTA         -->
    <div class="d-flex flex-column flex-lg-row gap-3 align-items-start w-100">
      <!-- PANEL IZQUIERDO: DIRECTORIO INSTITUCIONAL (310px EN DESKTOP)          -->
      <aside
        v-if="!authStore.isDocente"
        class="card border shadow-xs rounded-4 p-3 bg-body flex-shrink-0 w-100 sidebar-directorio"
      >
        <div class="d-flex align-items-center justify-content-between mb-3">
          <div class="d-flex align-items-center gap-2">
            <CalendarDaysIcon :size="17" animate-on-view class="text-primary" />
            <h2 class="h6 fw-extrabold text-body mb-0" style="font-size: 0.85rem">
              Directorio de Personal
            </h2>
          </div>
          <span class="badge bg-body-tertiary text-secondary border fw-bold tabular-nums" style="font-size: 0.68rem">
            {{ horarioStore.totalPersonal }} funcionarios
          </span>
        </div>

        <!-- Buscador -->
        <div class="input-group input-group-sm mb-3">
          <span class="input-group-text bg-body-tertiary text-secondary border-end-0 rounded-start-3">
            <SearchIcon :size="14" />
          </span>
          <input
            v-model="horarioStore.filtroTexto"
            type="text"
            class="form-control border-start-0 rounded-end-3"
            placeholder="Buscar funcionario o CI..."
            style="font-size: 0.78rem"
          />
          <AnimateIcon v-if="horarioStore.filtroTexto" animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-outline-secondary border-start-0"
              @click="horarioStore.filtroTexto = ''"
            >
              <XIcon :size="13" />
            </button>
          </AnimateIcon>
        </div>

        <!-- Pestañas Segmentadas de Filtro Rápido -->
        <div class="row g-1 p-1 rounded-3 bg-body-tertiary border mb-3 mx-0">
          <div class="col-4 px-1">
            <button
              type="button"
              class="btn btn-sm w-100 py-1 px-1 rounded-2 fw-semibold border-0"
              :class="
                horarioStore.filtroEstado === 'Todos'
                  ? 'bg-body text-body shadow-xs fw-bold'
                  : 'text-secondary'
              "
              style="font-size: 0.68rem"
              @click="horarioStore.filtroEstado = 'Todos'"
            >
              Todos ({{ horarioStore.totalPersonal }})
            </button>
          </div>
          <div class="col-4 px-1">
            <button
              type="button"
              class="btn btn-sm w-100 py-1 px-1 rounded-2 fw-semibold border-0"
              :class="
                horarioStore.filtroEstado === 'Asignados'
                  ? 'bg-body text-success shadow-xs fw-bold'
                  : 'text-secondary'
              "
              style="font-size: 0.68rem"
              @click="horarioStore.filtroEstado = 'Asignados'"
            >
              Asignados ({{ horarioStore.totalAsignados }})
            </button>
          </div>
          <div class="col-4 px-1">
            <button
              type="button"
              class="btn btn-sm w-100 py-1 px-1 rounded-2 fw-semibold border-0"
              :class="
                horarioStore.filtroEstado === 'Pendientes'
                  ? 'bg-body text-warning shadow-xs fw-bold'
                  : 'text-secondary'
              "
              style="font-size: 0.68rem"
              @click="horarioStore.filtroEstado = 'Pendientes'"
            >
              Pend. ({{ horarioStore.totalPendientes }})
            </button>
          </div>
        </div>

        <!-- Lista de Funcionarios -->
        <div class="d-flex flex-column gap-2">
          <div
            v-if="horarioStore.isLoading && horarioStore.personalList.length === 0"
            class="p-4 text-center text-secondary small"
          >
            <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
            Cargando personal...
          </div>

          <div
            v-for="p in personalDirectorioPaginado"
            v-else
            :key="p.id_personal"
            role="button"
            class="p-2 rounded-3 d-flex align-items-center justify-content-between gap-2 transition-surface"
            :class="
              horarioStore.funcionarioSeleccionado?.id_personal === p.id_personal
                ? 'bg-info bg-opacity-10 border border-info border-opacity-50 shadow-xs'
                : 'border border-transparent hover-row-sanjines'
            "
            @click="horarioStore.seleccionarFuncionario(p.id_personal)"
          >
            <div class="d-flex align-items-center gap-2 overflow-hidden">
              <div
                class="rounded-3 text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0 shadow-xs"
                :style="{
                  width: '32px',
                  height: '32px',
                  fontSize: '0.72rem',
                  backgroundColor: obtenerColorAvatar(p.id_personal),
                }"
              >
                {{ p.iniciales || 'U' }}
              </div>
              <div class="overflow-hidden">
                <span class="d-block fw-bold text-body text-truncate" style="font-size: 0.76rem">
                  {{ p.nombreCompleto }}
                </span>
                <span class="d-block text-secondary text-truncate" style="font-size: 0.68rem">
                  {{ p.cargo }}
                </span>
                <div class="d-flex align-items-center gap-1 text-secondary tabular-nums" style="font-size: 0.62rem">
                  <span>CI: {{ p.ci }}</span>
                  <span>•</span>
                  <span>RDA: {{ p.rda || 'S/D' }}</span>
                </div>
              </div>
            </div>

            <span
              class="badge rounded-pill flex-shrink-0"
              :class="p.tieneHorario ? 'bg-success text-white' : 'bg-warning text-dark'"
              style="font-size: 0.6rem"
            >
              {{ p.estadoHorarioTexto || (p.tieneHorario ? 'Asignado' : 'Pendiente') }}
            </span>
          </div>

          <div
            v-if="!horarioStore.isLoading && horarioStore.personalFiltrado.length === 0"
            class="p-4 text-center text-secondary small"
          >
            No se encontraron funcionarios.
          </div>
        </div>

        <TablePagination
          v-model:current-page="paginaDirectorio"
          v-model:page-size="tamanoDirectorio"
          :total-pages="totalPaginasDirectorio"
          :total-items="totalDirectorioPaginado"
          compact
          item-label="funcionarios"
          aria-label="Paginación de directorio de personal"
        />
      </aside>

      <!-- PANEL DERECHO: MATRIZ SEMANAL PEDAGÓGICA (TABLA COMPACTA CALIBRADA)   -->
      <main class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body flex-grow-1 w-100" style="min-width: 0">
        <!-- 1. Cabecera del Funcionario Seleccionado y Parámetros de Turno / Recreo -->
        <div class="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3 pb-3 mb-3 border-bottom">
          <div class="d-flex align-items-center gap-3 overflow-hidden">
            <div
              class="rounded-4 text-white d-flex align-items-center justify-content-center fw-extrabold flex-shrink-0 shadow-xs"
              :style="{
                width: '42px',
                height: '42px',
                fontSize: '0.82rem',
                backgroundColor: obtenerColorAvatar(horarioStore.funcionarioSeleccionado?.id_personal || 1),
              }"
            >
              {{ horarioStore.funcionarioSeleccionado?.iniciales || 'U' }}
            </div>
            <div class="overflow-hidden">
              <div class="d-flex flex-wrap align-items-center gap-2">
                <h3 class="h6 fw-extrabold text-body mb-0 text-truncate">
                  {{ horarioStore.funcionarioSeleccionado?.nombreCompleto || 'Cargando funcionario...' }}
                </h3>
                <span
                  class="badge fw-bold"
                  :class="horarioStore.esModificacion ? 'bg-warning text-dark' : 'bg-info text-white'"
                  style="font-size: 0.65rem"
                >
                  {{ horarioStore.esModificacion ? 'Modificando Horario' : 'Nueva Programación' }}
                </span>
              </div>
              <div class="d-flex flex-wrap align-items-center gap-2 text-secondary mt-1" style="font-size: 0.72rem">
                <span>{{ horarioStore.funcionarioSeleccionado?.cargo || 'Personal institucional' }}</span>
                <span>•</span>
                <span class="tabular-nums">Ítem #{{ horarioStore.funcionarioSeleccionado?.item || 'S/I' }}</span>
                <span>•</span>
                <span class="tabular-nums">{{ textoCargaHorariaSeleccionado }}</span>
              </div>
            </div>
          </div>

          <!-- Selectores Integrados de Turno y Recreo -->
          <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
            <div class="d-flex align-items-center gap-2">
              <span class="text-secondary fw-bold" style="font-size: 0.75rem">Turno:</span>
              <select
                class="form-select form-select-sm rounded-3 fw-bold"
                style="width: auto; font-size: 0.75rem"
                :value="horarioStore.turnoSeleccionadoId"
                :disabled="esModoLectura"
                @change="horarioStore.cambiarTurnoGlobal($event.target.value)"
              >
                <option v-for="t in turnosVisibles" :key="t.id_turno" :value="t.id_turno">
                  {{ t.nombre_turno }} ({{ t.hora_inicio_defecto }} - {{ t.hora_fin_defecto }})
                </option>
              </select>
            </div>

            <div v-if="!esTurnoTarde" class="d-flex align-items-center gap-2">
              <span class="text-secondary fw-bold" style="font-size: 0.75rem">Recreo:</span>
              <select
                v-model="horarioStore.duracionRecreo"
                :disabled="esModoLectura"
                class="form-select form-select-sm rounded-3 fw-bold"
                style="width: auto; font-size: 0.75rem"
              >
                <option value="15 minutos (10:00 - 10:15)">15 min (10:00 - 10:15)</option>
                <option value="30 minutos (10:00 - 10:30)">30 min (10:00 - 10:30)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- 2. Barra de Atajos Semanales Globales (Solo en modo edición) -->
        <div
          v-if="!esModoLectura"
          class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded-3 bg-body-tertiary border mb-3"
        >
          <div class="d-flex align-items-center gap-2 fw-bold text-body" style="font-size: 0.75rem">
            <ClockCheckIcon :size="15" style="color: var(--sanjines-secondary)" />
            <span>Atajos Semanales:</span>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              class="btn btn-sm btn-outline-primary rounded-2 fw-bold py-1 px-3"
              style="font-size: 0.7rem"
              :title="`Aplica ${turnoActual?.hora_inicio_defecto || '08:00'} a ${turnoActual?.hora_fin_defecto || '12:30'} a todos los días de la semana`"
              @click="horarioStore.aplicarJornadaCompletaSemanal()"
            >
              Toda la Semana ({{ turnoActual?.hora_inicio_defecto || '08:00' }} - {{ turnoActual?.hora_fin_defecto || '12:30' }})
            </button>
            <button
              type="button"
              class="btn btn-sm btn-outline-success rounded-2 fw-bold py-1 px-3"
              style="font-size: 0.7rem"
              title="Copia las horas del Lunes a Martes, Miércoles, Jueves y Viernes"
              @click="horarioStore.copiarLunesATodaLaSemana()"
            >
              Copiar Lunes a Toda la Semana
            </button>
            <button
              type="button"
              class="btn btn-sm btn-outline-danger rounded-2 fw-bold py-1 px-3"
              style="font-size: 0.7rem"
              title="Establece todos los días como días libres"
              @click="horarioStore.marcarTodoLibre()"
            >
              Marcar Todo Libre
            </button>
          </div>
        </div>

        <!-- 3. Matriz Estructurada en Tabla Compacta de 4 Columnas Calibradas -->
        <div class="table-responsive rounded-3 border">
          <table class="table table-institucional table-sm align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-3" style="width: 155px">Día y Estado</th>
                <th>Plantilla / Horario Oficial</th>
                <th class="text-center" style="width: 215px">Horario Efectivo</th>
                <th class="text-center pe-3" style="width: 165px">Carga Pedagógica</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="horarioStore.isLoading && horarioStore.programacionSemanal.length === 0">
                <td colspan="4" class="text-center py-4 text-secondary small">
                  <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                  Cargando programación semanal...
                </td>
              </tr>

              <tr
                v-for="dia in horarioStore.programacionSemanal"
                v-else
                :key="dia.diaSemana"
                :class="{ 'table-danger': dia.tieneIncongruencia }"
              >
                <!-- Col 1: Día y Toggle Laboral / Libre -->
                <td class="py-2 ps-3">
                  <div class="d-flex align-items-center gap-3">
                    <div
                      class="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                      :class="
                        dia.esLaboral
                          ? 'bg-primary bg-opacity-10 text-primary'
                          : 'bg-body-tertiary text-secondary border'
                      "
                      style="width: 30px; height: 30px"
                    >
                      <component :is="dia.esLaboral ? BookOpenIcon : CoffeeIcon" :size="14" />
                    </div>
                    <div>
                      <span class="d-block fw-extrabold text-body lh-1" style="font-size: 0.78rem">
                        {{ dia.diaSemana }}
                      </span>
                      <div class="form-check form-switch mb-0 mt-1 d-flex align-items-center gap-2 ps-0">
                        <input
                          :id="`sw-${dia.diaSemana}`"
                          v-model="dia.esLaboral"
                          type="checkbox"
                          class="form-check-input ms-0 mt-0 cursor-pointer"
                          style="width: 28px; height: 14px"
                          :disabled="esModoLectura"
                          @change="onToggleLaboral(dia)"
                        />
                        <label
                          :for="`sw-${dia.diaSemana}`"
                          class="form-check-label fw-bold cursor-pointer"
                          :class="dia.esLaboral ? 'text-primary' : 'text-secondary'"
                          style="font-size: 0.66rem"
                        >
                          {{ dia.esLaboral ? 'Laboral' : 'Libre' }}
                        </label>
                      </div>
                    </div>
                  </div>
                </td>

                <!-- Col 2: Combobox con Opciones Oficiales de Horario -->
                <td class="py-2">
                  <select
                    :value="dia.presetOpcion"
                    :disabled="esModoLectura || !dia.esLaboral"
                    class="form-select form-select-sm rounded-3 fw-semibold"
                    :class="{ 'opacity-50': !dia.esLaboral }"
                    style="max-width: 225px; font-size: 0.76rem"
                    @change="onCambiarPresetDia(dia, $event.target.value)"
                  >
                    <template v-if="esTurnoTarde">
                      <option value="completo_tarde">13:30 - 18:00 (Completo)</option>
                      <option value="personalizado" disabled>Personalizado...</option>
                      <option value="libre">Día Libre</option>
                    </template>
                    <template v-else>
                      <option value="completo">08:00 - 12:30 (Completo)</option>
                      <option value="p1_p2">08:00 - 09:30 (P1 - P2)</option>
                      <option value="hasta_recreo">08:00 - 10:00 (Hasta Recreo)</option>
                      <option value="post_recreo">10:15 - 12:30 (Post-Recreo)</option>
                      <option value="personalizado" disabled>Personalizado...</option>
                      <option value="libre">Día Libre</option>
                    </template>
                  </select>
                </td>

                <!-- Col 3: Inputs de Horario Efectivo Compactos -->
                <td class="py-2 text-center">
                  <div class="d-inline-flex align-items-center justify-content-center gap-2">
                    <input
                      v-model="dia.horaEntrada"
                      type="time"
                      :disabled="!dia.esLaboral || esModoLectura"
                      class="form-control form-control-sm text-center fw-bold tabular-nums rounded-2 px-1"
                      :class="{ 'is-invalid': dia.tieneIncongruencia }"
                      style="width: 92px; height: 31px; font-size: 0.76rem"
                    />
                    <span class="text-secondary fw-bold" style="font-size: 0.72rem">a</span>
                    <input
                      v-model="dia.horaSalida"
                      type="time"
                      :disabled="!dia.esLaboral || esModoLectura"
                      class="form-control form-control-sm text-center fw-bold tabular-nums rounded-2 px-1"
                      :class="{ 'is-invalid': dia.tieneIncongruencia }"
                      style="width: 92px; height: 31px; font-size: 0.76rem"
                    />
                  </div>
                </td>

                <!-- Col 4: Carga Pedagógica (Badge Conciso en 1 Línea) -->
                <td class="py-2 pe-3 text-center">
                  <span
                    class="badge rounded-2 py-2 px-3 fw-bold d-inline-flex align-items-center justify-content-center"
                    :class="
                      dia.tieneIncongruencia
                        ? 'bg-danger text-white'
                        : dia.esLaboral
                          ? 'bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25'
                          : 'bg-body-tertiary text-secondary border'
                    "
                    style="min-width: 132px; font-size: 0.68rem"
                  >
                    {{ dia.resumenPeriodos }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 4. Pie de Acciones y Normativa -->
        <div class="pt-3 mt-3 border-top d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
          <div class="d-flex align-items-center gap-2 text-secondary" style="font-size: 0.75rem">
            <InfoIcon :size="15" class="text-primary flex-shrink-0" />
            <span>
              Normativa Sanjinés 1: Turno {{ turnoActual?.nombre_turno || 'Mañana' }} ({{ turnoActual?.hora_inicio_defecto || '08:00' }} a {{ turnoActual?.hora_fin_defecto || '12:30' }}), tolerancia oficial {{ toleranciaActual }} min.
            </span>
          </div>

          <!-- Botones de Acción (Solo si no es modo lectura) -->
          <div v-if="!esModoLectura" class="d-flex align-items-center gap-2 justify-content-end flex-shrink-0">
            <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-sm btn-success rounded-3 px-3 py-2 text-white fw-bold d-inline-flex align-items-center gap-2 shadow-xs"
                :disabled="horarioStore.isSaving || !horarioStore.funcionarioSeleccionado"
                title="Aplica este esquema semanal a toda la nómina institucional activa"
                @click="solicitarAsignacionMasiva"
              >
                <LayersIcon :size="15" />
                <span>Asignar a Todos</span>
              </button>
            </AnimateIcon>

            <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-sm rounded-3 px-3 py-2 fw-bold d-inline-flex align-items-center gap-2 shadow-xs"
                :class="horarioStore.esModificacion ? 'btn-warning text-dark' : 'btn-primary text-white'"
                :disabled="horarioStore.isSaving || !horarioStore.funcionarioSeleccionado"
                @click="solicitarGuardar"
              >
                <component :is="horarioStore.esModificacion ? PencilLineIcon : SaveIcon" :size="15" />
                <span>{{ horarioStore.esModificacion ? 'Modificar Horario' : 'Guardar Horario' }}</span>
              </button>
            </AnimateIcon>
          </div>
        </div>
      </main>
    </div>

    <!-- MODAL 1: CONFIRMAR GUARDAR / MODIFICAR HORARIO                            -->
    <BsModal :model-value="modalGuardarAbierto" @update:model-value="cerrarModales()" content-class="rounded-4 border shadow-lg p-4 bg-body">
      <div class="d-flex align-items-start justify-content-between gap-3 mb-3">
        <div class="d-flex align-items-center gap-3">
          <div
            class="p-3 rounded-3"
            :class="
              horarioStore.esModificacion
                ? 'bg-warning bg-opacity-15 text-warning'
                : 'bg-primary bg-opacity-10 text-primary'
            "
          >
            <component :is="horarioStore.esModificacion ? PencilLineIcon : SaveIcon" :size="22" animate />
          </div>
          <div>
            <h3 class="h6 fw-extrabold text-body mb-0">
              {{
                horarioStore.esModificacion
                  ? 'Confirmar Modificación de Horario'
                  : 'Confirmar Nueva Asignación'
              }}
            </h3>
            <small class="text-secondary">
              Gestión {{ horarioStore.gestionActual }} • U.E. José Ignacio de Sanjinés 1
            </small>
          </div>
        </div>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="p-3 rounded-3 bg-body-tertiary border mb-3">
        <span class="d-block text-secondary fw-bold text-uppercase" style="font-size: 0.65rem">
          Funcionario seleccionado:
        </span>
        <span class="d-block fw-extrabold text-body small">
          {{ horarioStore.funcionarioSeleccionado?.nombreCompleto }}
        </span>
        <small class="text-secondary">
          {{ horarioStore.funcionarioSeleccionado?.cargo }} (CI: {{ horarioStore.funcionarioSeleccionado?.ci }})
        </small>
      </div>

      <div class="mb-3">
        <span class="d-block small fw-bold text-body mb-2">
          {{ horarioStore.esModificacion ? 'Cambios detectados:' : 'Programación a registrar:' }}
        </span>
        <div class="p-3 rounded-3 bg-body-tertiary border overflow-y-auto" style="max-height: 175px">
          <template v-if="horarioStore.esModificacion">
            <div
              v-for="(cambio, cIdx) in horarioStore.cambiosDetectados"
              :key="cIdx"
              class="d-flex align-items-center gap-2 small fw-medium text-body py-1"
            >
              <ArrowRightIcon :size="13" class="text-warning flex-shrink-0" />
              <span>{{ cambio }}</span>
            </div>
            <div
              v-if="horarioStore.cambiosDetectados.length === 0"
              class="text-secondary fst-italic text-center py-2 small"
            >
              No se registraron cambios respecto al horario almacenado previamente.
            </div>
          </template>
          <template v-else>
            <div
              v-for="dia in horarioStore.programacionSemanal"
              :key="dia.diaSemana"
              class="d-flex align-items-center justify-content-between small py-1"
            >
              <span class="fw-semibold text-body">{{ dia.diaSemana }}:</span>
              <span :class="dia.esLaboral ? 'text-primary fw-bold' : 'text-secondary'">
                {{ dia.esLaboral ? `${dia.horaEntrada} a ${dia.horaSalida}` : 'Libre (Sin Clases)' }}
              </span>
            </div>
          </template>
        </div>
      </div>

      <div class="d-flex align-items-center justify-content-end gap-2 pt-2 border-top">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary rounded-3 px-3"
          @click="cerrarModales"
        >
          Cancelar
        </button>
        <button
          type="button"
          :disabled="horarioStore.isSaving"
          class="btn btn-sm rounded-3 px-3 fw-bold"
          :class="horarioStore.esModificacion ? 'btn-warning text-dark' : 'btn-primary text-white'"
          @click="confirmarGuardar"
        >
          <span v-if="horarioStore.isSaving" class="spinner-border spinner-border-sm me-1" role="status"></span>
          <span>Confirmar y Guardar</span>
        </button>
      </div>
    </BsModal>

    <!-- MODAL 2: CONFIRMAR ASIGNACIÓN MASIVA                                      -->
    <BsModal :model-value="modalMasivoAbierto" @update:model-value="cerrarModales()" content-class="rounded-4 border shadow-lg p-4 bg-body">
      <div class="d-flex align-items-start justify-content-between gap-3 mb-3">
        <div class="d-flex align-items-center gap-3">
          <div class="p-3 rounded-3 bg-success bg-opacity-10 text-success">
            <LayersIcon :size="22" animate />
          </div>
          <div>
            <h3 class="h6 fw-extrabold text-body mb-0">Asignación Masiva Institucional</h3>
            <small class="text-secondary">
              U.E. José Ignacio de Sanjinés 1 • Gestión {{ horarioStore.gestionActual }}
            </small>
          </div>
        </div>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="p-3 rounded-3 bg-warning bg-opacity-10 border border-warning border-opacity-25 d-flex align-items-start gap-3 mb-3">
        <TriangleAlertIcon :size="18" animate class="text-warning flex-shrink-0 mt-1" />
        <div class="small">
          <span class="d-block fw-bold text-warning">Atención: Reemplazará los horarios vigentes</span>
          <span class="text-body">
            El esquema configurado será asignado de forma homogénea a toda la nómina institucional activa ({{ horarioStore.totalPersonal }} personas).
          </span>
        </div>
      </div>

      <div class="d-flex align-items-center justify-content-end gap-2 pt-2 border-top">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary rounded-3 px-3"
          @click="cerrarModales"
        >
          Cancelar
        </button>
        <button
          type="button"
          :disabled="horarioStore.isSaving"
          class="btn btn-sm btn-success text-white rounded-3 px-3 fw-bold"
          @click="confirmarAsignacionMasiva"
        >
          <span v-if="horarioStore.isSaving" class="spinner-border spinner-border-sm me-1" role="status"></span>
          <span>Sí, Aplicar a Todos</span>
        </button>
      </div>
    </BsModal>

    <!-- MODAL 3: CONFIGURACIÓN DE TOLERANCIA POR TURNO (SOLO ADMINISTRADOR)       -->
    <BsModal :model-value="modalTurnosAbierto" @update:model-value="cerrarModales()" content-class="rounded-4 border shadow-lg p-4 bg-body">
      <div class="d-flex align-items-start justify-content-between gap-3 mb-3">
        <div class="d-flex align-items-center gap-3">
          <div class="p-3 rounded-3 bg-primary bg-opacity-10 text-primary">
            <ClockIcon :size="22" animate />
          </div>
          <div>
            <h3 class="h6 fw-extrabold text-body mb-0">Tolerancia Reglamentaria por Turno</h3>
            <small class="text-secondary">
              Minutos de gracia al ingreso antes de computar atraso (0 a 60 min).
            </small>
          </div>
        </div>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div v-if="errorTurno" class="alert alert-danger py-2 small mb-3">
        {{ errorTurno }}
      </div>

      <div class="d-flex flex-column gap-3 mb-4">
        <div
          v-for="t in formTurnos"
          :key="t.id_turno"
          class="p-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between gap-3"
        >
          <div>
            <span class="d-block fw-bold text-body small">Turno {{ t.nombre_turno }}</span>
            <small class="text-secondary">{{ t.hora_inicio_defecto }} a {{ t.hora_fin_defecto }}</small>
          </div>
          <div class="input-group input-group-sm" style="width: 130px">
            <input
              v-model.number="t.tolerancia_minutos"
              type="number"
              min="0"
              max="60"
              class="form-control text-center fw-bold tabular-nums"
            />
            <span class="input-group-text">min</span>
          </div>
        </div>
      </div>

      <div class="d-flex align-items-center justify-content-end gap-2 pt-2 border-top">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary rounded-3 px-3"
          @click="cerrarModales"
        >
          Cancelar
        </button>
        <button
          type="button"
          :disabled="horarioStore.isSaving"
          class="btn btn-sm btn-primary rounded-3 px-3 fw-bold"
          @click="guardarConfiguracionTurnos"
        >
          <span v-if="horarioStore.isSaving" class="spinner-border spinner-border-sm me-1" role="status"></span>
          <span>Guardar Tolerancia</span>
        </button>
      </div>
    </BsModal>
  </div>
</template>

<style scoped>
@media (min-width: 992px) {
  .sidebar-directorio {
    width: 310px !important;
  }
}

.hover-row-sanjines:hover {
  background-color: var(--sanjines-surface-subtle);
}
</style>
