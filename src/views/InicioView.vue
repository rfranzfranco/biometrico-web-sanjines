<script setup>
import { ref, computed, markRaw, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useAsistenciaStore } from '../stores/asistenciaStore'
import { usePersonalStore } from '../stores/personalStore'
import { biometricoBridgeService } from '../services/biometricoBridgeService'
import {
  AnimateIcon,
  SunIcon,
  ClockIcon,
  ShieldCheckIcon,
  FingerprintIcon,
  ActivityIcon,
  UsersIcon,
  FileCheckIcon,
  FileSpreadsheetIcon,
  ArrowRightIcon,
  Building2Icon,
  CalendarCheckIcon,
  ShieldAlertIcon,
  UserCogIcon,
} from '../components/animate-ui/icons'

const router = useRouter()
const authStore = useAuthStore()
const asistenciaStore = useAsistenciaStore()
const personalStore = usePersonalStore()

const sensorLectorActivo = ref(false)
const sensorVerificado = ref(false)

onMounted(async () => {
  const tareas = [
    asistenciaStore.cargarToleranciaOficial(),
    asistenciaStore.cargarMarcaciones(asistenciaStore.fechaHoyISO()),
  ]
  if (!authStore.isDocente) {
    tareas.push(personalStore.cargarPersonal())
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
})

const fechaLarga = computed(() => {
  const hoy = new Date()
  return hoy.toLocaleDateString('es-BO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
})

function irA(ruta) {
  router.push(ruta)
}

const modulosDocente = [
  {
    ruta: '/asistencia',
    categoria: 'Consultas',
    titulo: 'Historial de Asistencias',
    descripcion: 'Historial mensual de marcaciones de entrada, salida y puntualidad registrada.',
    accion: 'Ver mis asistencias',
    icono: markRaw(FileSpreadsheetIcon),
  },
  {
    ruta: '/horarios',
    categoria: 'Carga Horaria',
    titulo: 'Consulta de Horarios',
    descripcion: 'Distribución de períodos pedagógicos de 45 minutos asignados de Lunes a Viernes.',
    accion: 'Consultar horario',
    icono: markRaw(ClockIcon),
  },
  {
    ruta: '/justificaciones',
    categoria: 'Trámites',
    titulo: 'Justificaciones y Licencias',
    descripcion: 'Tramitación de licencias oficiales con respaldo digital y seguimiento al dictamen.',
    accion: 'Gestionar licencias',
    icono: markRaw(FileCheckIcon),
  },
]

const modulosInstitucionales = computed(() => {
  const base = [
    {
      ruta: '/kiosco',
      categoria: 'Operación',
      titulo: 'Terminal de Marcación',
      descripcion: 'Estación interactiva dactilar con lector óptico USB DigitalPersona U.are.U 4500 y guía auditiva.',
      accion: 'Abrir módulo',
      icono: markRaw(FingerprintIcon),
    },
    {
      ruta: '/dashboard',
      categoria: 'Operación',
      titulo: 'Monitoreo de Asistencia',
      descripcion: 'Supervisión en tiempo real de ingresos, salidas y retrasos de la jornada escolar.',
      accion: 'Abrir módulo',
      icono: markRaw(ActivityIcon),
    },
    {
      ruta: '/personal',
      categoria: 'Gestión Escolar',
      titulo: 'Docentes y Personal',
      descripcion: 'Administración del plantel docente, datos curriculares y enrolamiento dactilar.',
      accion: 'Abrir módulo',
      icono: markRaw(UsersIcon),
    },
    {
      ruta: '/horarios',
      categoria: 'Gestión Escolar',
      titulo: 'Asignación de Horarios',
      descripcion: `Matriz semanal de períodos pedagógicos y margen reglamentario de ${asistenciaStore.toleranciaOficial} minutos.`,
      accion: 'Abrir módulo',
      icono: markRaw(ClockIcon),
    },
    {
      ruta: '/justificaciones',
      categoria: 'Gestión Escolar',
      titulo: 'Justificaciones y Licencias',
      descripcion: 'Recepción de solicitudes, verificación de respaldos y emisión de dictamen oficial.',
      accion: 'Abrir módulo',
      icono: markRaw(FileCheckIcon),
    },
    {
      ruta: '/asistencia',
      categoria: 'Reportes',
      titulo: 'Planillas y Reportes',
      descripcion: 'Consolidación mensual de asistencia, extractos diarios e impresión distrital.',
      accion: 'Abrir módulo',
      icono: markRaw(FileSpreadsheetIcon),
    },
  ]

  if (authStore.isAdmin || authStore.isDirectora) {
    base.push({
      ruta: '/usuarios',
      categoria: 'Seguridad',
      titulo: 'Gestión de Usuarios',
      descripcion: 'Control de cuentas institucionales, restablecimiento de claves y relación 1:1.',
      accion: 'Abrir módulo',
      icono: markRaw(UserCogIcon),
    })
  }

  if (authStore.isAdmin || authStore.isDirectora) {
    base.push({
      ruta: '/auditoria',
      categoria: 'Seguridad',
      titulo: 'Auditoría del Sistema',
      descripcion: 'Registro inalterable de transacciones, altas, bajas y accesos al sistema.',
      accion: 'Abrir módulo',
      icono: markRaw(ShieldAlertIcon),
    })
  }

  return base
})
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">
    <!-- 0. ENCABEZADO INSTITUCIONAL PRINCIPAL (CARD + CARD-BODY BOOTSTRAP 5)      -->
    <div class="card border shadow-xs rounded-4 bg-body">
      <div class="card-body p-4 p-lg-5">
        <div class="d-flex flex-column flex-md-row align-items-center gap-4 text-center text-md-start">
          <!-- Escudo Escolar Oficial -->
          <div
            class="rounded-circle bg-white p-2 shadow-sm border flex-shrink-0 d-flex align-items-center justify-content-center"
            style="width: 96px; height: 96px"
          >
            <img
              src="/images/icono_joseIgnacioSanjines.ico"
              alt="Escudo U.E. Sanjinés 1"
              style="width: 72px; height: 72px; object-fit: contain"
            />
          </div>

          <!-- Identidad Institucional -->
          <div class="flex-grow-1">
            <div
              class="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 mb-2"
            >
              <span class="badge bg-primary text-uppercase" style="font-size: 0.72rem">
                U.E. Sanjinés 1
              </span>
              <span class="badge bg-secondary text-uppercase" style="font-size: 0.72rem">
                Distrito Oruro • SIE 81230110
              </span>
              <span
                v-if="authStore.isDocente"
                class="badge text-white fw-bold"
                style="background-color: var(--sanjines-brand-sky); font-size: 0.72rem"
              >
                Portal Docente
              </span>
            </div>

            <h1 class="h3 fw-extrabold text-body mb-2 tracking-tight">
              {{
                authStore.isDocente
                  ? 'Portal del Personal Docente'
                  : 'Sistema de Control de Asistencia Biométrico'
              }}
            </h1>

            <p class="text-secondary small mb-3 max-w-2xl mx-auto mx-md-0">
              {{
                authStore.isDocente
                  ? 'Plataforma oficial para la consulta de marcaciones registradas, matriz de horarios pedagógicos y gestión de justificaciones de licencia.'
                  : 'Plataforma institucional para el registro dactilar, monitoreo de puntualidad escolar y emisión de planillas distritales.'
              }}
            </p>

            <div
              class="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 text-secondary small"
            >
              <span class="fw-semibold text-body">Usuario Activo:</span>
              <span>{{ authStore.userName }} ({{ authStore.userRole }})</span>
              <span class="d-none d-sm-inline">•</span>
              <span class="text-capitalize">{{ fechaLarga }}</span>
            </div>
          </div>

          <!-- Botón Rápido Terminal (No docentes) -->
          <div v-if="!authStore.isDocente" class="flex-shrink-0">
            <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-primary rounded-3 px-4 py-3 fw-bold d-flex align-items-center gap-2 shadow-sm"
                @click="irA('/kiosco')"
              >
                <FingerprintIcon :size="20" />
                <span>Terminal de Marcación</span>
              </button>
            </AnimateIcon>
          </div>
        </div>
      </div>
    </div>

    <!-- 1. BARRA DE ESTADO OPERATIVO ESCOLAR (3 CARDS CUADRADAS E IGUALADAS)      -->
    <div class="row g-3">
      <div class="col-md-4">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4 d-flex align-items-center gap-3">
              <div
                class="rounded-3 bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center flex-shrink-0"
                style="width: 50px; height: 50px"
              >
                <SunIcon :size="25" />
              </div>
              <div class="lh-sm">
                <span
                  class="d-block text-secondary text-uppercase fw-bold mb-1"
                  style="font-size: 0.7rem; letter-spacing: 0.04em"
                >
                  Turno Activo
                </span>
                <span class="d-block fs-5 fw-extrabold text-primary mb-1">Mañana</span>
                <small class="d-block text-secondary">08:00 a 12:30 (Jornada Escolar)</small>
              </div>
            </div>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-md-4">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4 d-flex align-items-center gap-3">
              <div
                class="rounded-3 bg-warning bg-opacity-10 text-warning d-inline-flex align-items-center justify-content-center flex-shrink-0"
                style="width: 50px; height: 50px"
              >
                <ClockIcon :size="25" />
              </div>
              <div class="lh-sm">
                <span
                  class="d-block text-secondary text-uppercase fw-bold mb-1"
                  style="font-size: 0.7rem; letter-spacing: 0.04em"
                >
                  Tolerancia Normativa
                </span>
                <span class="d-block fs-5 fw-extrabold text-warning mb-1">
                  {{ asistenciaStore.toleranciaOficial }} Minutos
                </span>
                <small class="d-block text-secondary">Margen reglamentario sin atraso</small>
              </div>
            </div>
          </div>
        </AnimateIcon>
      </div>

      <div class="col-md-4">
        <AnimateIcon animate-on-hover complete-on-stop as-child>
          <div class="card h-100 border shadow-xs rounded-4 bg-body">
            <div class="card-body p-3 px-4 d-flex align-items-center gap-3">
              <div
                class="rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                :class="
                  authStore.isDocente || sensorLectorActivo
                    ? 'bg-success bg-opacity-10 text-success'
                    : 'bg-warning bg-opacity-10 text-warning-emphasis'
                "
                style="width: 50px; height: 50px"
              >
                <component :is="authStore.isDocente ? Building2Icon : ShieldCheckIcon" :size="25" />
              </div>
              <div class="lh-sm">
                <span
                  class="d-block text-secondary text-uppercase fw-bold mb-1"
                  style="font-size: 0.7rem; letter-spacing: 0.04em"
                >
                  {{ authStore.isDocente ? 'Punto de Registro' : 'Sensor Dactilar' }}
                </span>
                <span
                  class="d-block fs-5 fw-extrabold mb-1"
                  :class="authStore.isDocente || sensorLectorActivo ? 'text-success' : 'text-warning-emphasis'"
                >
                  {{
                    authStore.isDocente
                      ? 'Secretaría / Portería'
                      : sensorLectorActivo
                        ? 'U.are.U 4500 Listo'
                        : sensorVerificado
                          ? 'Sin Lector USB'
                          : 'Verificando lector...'
                  }}
                </span>
                <small class="d-block text-secondary">
                  {{
                    authStore.isDocente
                      ? 'Marcación presencial en lector USB'
                      : sensorLectorActivo
                        ? 'Lector óptico conectado y operativo'
                        : 'Conecte el lector o inicie el servicio local'
                  }}
                </small>
              </div>
            </div>
          </div>
        </AnimateIcon>
      </div>
    </div>

    <!-- 2. VISTA CONDICIONAL: CASO PORTAL DOCENTE                                 -->
    <template v-if="authStore.isDocente">
      <div class="card border shadow-xs rounded-4 bg-body">
        <div class="card-body p-4 d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <CalendarCheckIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-secondary text-uppercase" style="font-size: 0.68rem">
                Docencia Activa
              </span>
              <span class="badge bg-success" style="font-size: 0.68rem">Turno Mañana</span>
            </div>
            <h2 class="h5 fw-extrabold text-body mb-1">
              Fiscalización y Seguimiento de Asistencia Personal
            </h2>
            <p class="text-secondary small mb-0">
              El registro biométrico se efectúa de manera presencial en el lector USB ubicado en
              portería. Desde este portal usted puede revisar su historial de marcaciones,
              corroborar los períodos de su horario semanal y formalizar trámites de licencia con
              respaldo digital.
            </p>
          </div>
        </div>
      </div>

      <div class="row g-3">
        <div v-for="mod in modulosDocente" :key="mod.ruta" class="col-12 col-md-4">
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <div
              class="card h-100 border shadow-xs rounded-4 card-hover bg-body"
              role="button"
              tabindex="0"
              @click="irA(mod.ruta)"
              @keydown.enter="irA(mod.ruta)"
            >
              <div class="card-body p-4 d-flex flex-column">
                <div class="d-flex align-items-center justify-content-between mb-3">
                  <div class="icon-box-sanjines" style="width: 44px; height: 44px">
                    <component :is="mod.icono" :size="22" />
                  </div>
                  <span
                    class="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-bold text-uppercase"
                    style="font-size: 0.65rem; letter-spacing: 0.04em"
                  >
                    {{ mod.categoria }}
                  </span>
                </div>

                <h3 class="h6 fw-extrabold text-body mb-2">{{ mod.titulo }}</h3>
                <p class="text-secondary small mb-3 flex-grow-1 lh-base">
                  {{ mod.descripcion }}
                </p>

                <div
                  class="mt-auto pt-3 border-top d-flex align-items-center justify-content-between text-primary fw-bold small"
                >
                  <span>{{ mod.accion }}</span>
                  <ArrowRightIcon :size="16" />
                </div>
              </div>
            </div>
          </AnimateIcon>
        </div>
      </div>
    </template>

    <!-- 3. VISTA CONDICIONAL: MÓDULOS DEL SISTEMA INSTITUCIONAL (CUADRADOS 100%)  -->
    <template v-else>
      <div>
        <h2 class="h5 fw-extrabold mb-3 d-flex align-items-center gap-2 text-body tracking-tight">
          <Building2Icon :size="20" animate-on-view class="text-primary" />
          <span>Módulos del Sistema Institucional</span>
        </h2>

        <div class="row g-3">
          <div
            v-for="mod in modulosInstitucionales"
            :key="mod.ruta"
            class="col-12 col-sm-6 col-xl-3"
          >
            <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
              <div
                class="card h-100 border shadow-xs rounded-4 card-hover bg-body"
                role="button"
                tabindex="0"
                @click="irA(mod.ruta)"
                @keydown.enter="irA(mod.ruta)"
              >
                <div class="card-body p-4 d-flex flex-column">
                  <div class="d-flex align-items-center justify-content-between mb-3">
                    <div class="icon-box-sanjines" style="width: 44px; height: 44px">
                      <component :is="mod.icono" :size="22" />
                    </div>
                    <span
                      class="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-bold text-uppercase"
                      style="font-size: 0.65rem; letter-spacing: 0.04em"
                    >
                      {{ mod.categoria }}
                    </span>
                  </div>

                  <h3 class="h6 fw-extrabold text-body mb-2">{{ mod.titulo }}</h3>
                  <p class="text-secondary small mb-3 flex-grow-1 lh-base">
                    {{ mod.descripcion }}
                  </p>

                  <div
                    class="mt-auto pt-3 border-top d-flex align-items-center justify-content-between text-primary fw-bold small"
                  >
                    <span>{{ mod.accion }}</span>
                    <ArrowRightIcon :size="16" />
                  </div>
                </div>
              </div>
            </AnimateIcon>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
