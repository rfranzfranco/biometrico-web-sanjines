<script setup>
import BsModal from '../components/BsModal.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import { useToast } from '../composables/useToast'
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useJustificacionStore } from '../stores/justificacionStore'
import { usePersonalStore } from '../stores/personalStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  CircleCheckIcon,
  CirclePlusIcon,
  CircleXIcon,
  DownloadIcon,
  FileCheckIcon,
  FileTextIcon,
  PaperclipIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  XIcon,
} from '../components/animate-ui/icons'

const MAX_ARCHIVO_MB = 5
const MAX_ARCHIVO_BYTES = MAX_ARCHIVO_MB * 1024 * 1024 // 5 MB
const EXTENSIONES_PERMITIDAS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp']

const justificacionStore = useJustificacionStore()
const personalStore = usePersonalStore()
const authStore = useAuthStore()

const {
  currentPage: paginaJustificaciones,
  pageSize: tamanoPaginaJustificaciones,
  pageSizeOptions: opcionesTamanoJustificaciones,
  totalItems: totalJustificacionesPaginadas,
  totalPages: totalPaginasJustificaciones,
  paginatedItems: justificacionesPaginadas,
} = usePagination(() => justificacionStore.justificacionesFiltradas, {
  initialPageSize: 10,
  resetDeps: [
    () => justificacionStore.filtroTexto,
    () => justificacionStore.filtroEstado,
    () => justificacionStore.filtroTipo,
  ],
})

// Modales reactivos
const modalSolicitudAbierto = ref(false)
const modalDictamenAbierto = ref(false)
const modalDocAbierto = ref(false)
const modalCancelarAbierto = ref(false)

const justificacionSeleccionada = ref(null)
const observacionDictamen = ref('')
const errorDictamen = ref('')
const errorFormulario = ref('')
const guardando = ref(false)

// Visor de archivo adjunto real (autenticado vía Blob)
const cargandoAdjunto = ref(false)
const errorAdjunto = ref('')
const adjuntoPreviewUrl = ref('')
const adjuntoContentType = ref('')
const adjuntoFilename = ref('')

// Input de archivo en Modal Nueva Solicitud
const archivoInputRef = ref(null)
const archivoSeleccionado = ref(null)

const { mostrarToast } = useToast()

const CLASES_ESTADO = {
  warning: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  success: 'bg-success-subtle text-success-emphasis border border-success-subtle',
  danger: 'bg-danger-subtle text-danger-emphasis border border-danger-subtle',
  neutral: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle',
}

// Formulario de Solicitud
const formSolicitud = ref({
  id_personal: null,
  id_tipo_licencia: 1,
  fecha_inicio: '',
  fecha_fin: '',
  motivo: '',
  tipo_documento: 'Certificado Médico CNS / Formulario AVC-04',
})

const personalDisponible = computed(() =>
  personalStore.personalList.filter((p) => !p.esBajaLogica()),
)

const tipoSeleccionado = computed(() => {
  return justificacionStore.tiposLicencia.find(
    (t) => Number(t.id) === Number(formSolicitud.value.id_tipo_licencia),
  )
})

const diasCalculados = computed(() => {
  const ini = formSolicitud.value.fecha_inicio
  const fin = formSolicitud.value.fecha_fin
  if (!ini || !fin || fin < ini) return 0
  const t1 = new Date(`${ini}T00:00:00`).getTime()
  const t2 = new Date(`${fin}T00:00:00`).getTime()
  return Math.floor((t2 - t1) / (1000 * 60 * 60 * 24)) + 1
})

async function cargarDatosModulo() {
  const tareas = [justificacionStore.cargarJustificaciones()]
  if (!authStore.isDocente) {
    tareas.push(personalStore.cargarPersonal())
  }
  await Promise.all(tareas)
}

onMounted(async () => {
  await cargarDatosModulo()
})

onBeforeUnmount(() => {
  liberarPreviewAdjunto()
})

function liberarPreviewAdjunto() {
  if (adjuntoPreviewUrl.value) {
    URL.revokeObjectURL(adjuntoPreviewUrl.value)
    adjuntoPreviewUrl.value = ''
  }
  adjuntoContentType.value = ''
  adjuntoFilename.value = ''
  errorAdjunto.value = ''
}

function cerrarModales() {
  modalSolicitudAbierto.value = false
  modalDictamenAbierto.value = false
  modalDocAbierto.value = false
  modalCancelarAbierto.value = false
  justificacionSeleccionada.value = null
  errorFormulario.value = ''
  errorDictamen.value = ''
  observacionDictamen.value = ''
  limpiarArchivoSeleccionado()
  liberarPreviewAdjunto()
}

function limpiarArchivoSeleccionado() {
  archivoSeleccionado.value = null
  if (archivoInputRef.value) {
    archivoInputRef.value.value = ''
  }
}

function formatearTamanoArchivo(bytes) {
  if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function abrirModalSolicitud() {
  errorFormulario.value = ''
  limpiarArchivoSeleccionado()
  const hoy = justificacionStore.fechaHoyISO()

  let idPersonalInicial = null
  if (authStore.isDocente && authStore.user?.id_personal) {
    idPersonalInicial = Number(authStore.user.id_personal)
  } else if (personalDisponible.value.length > 0) {
    idPersonalInicial = personalDisponible.value[0].id_personal
  }

  const primerTipo = justificacionStore.tiposLicencia[0]
  formSolicitud.value = {
    id_personal: idPersonalInicial,
    id_tipo_licencia: primerTipo?.id || 1,
    fecha_inicio: hoy,
    fecha_fin: hoy,
    motivo: '',
    tipo_documento: primerTipo?.tipoDocumentoRequerido || 'Comprobante de respaldo',
  }

  modalSolicitudAbierto.value = true
}

function onCambioTipoLicencia() {
  if (tipoSeleccionado.value) {
    formSolicitud.value.tipo_documento =
      tipoSeleccionado.value.tipoDocumentoRequerido || 'Comprobante de respaldo'
  }
}

function onArchivoSeleccionado(event) {
  errorFormulario.value = ''
  const file = event.target.files?.[0] || null
  if (!file) {
    archivoSeleccionado.value = null
    return
  }

  const nombreBajo = file.name.toLowerCase()
  const extValida = EXTENSIONES_PERMITIDAS.some((ext) => nombreBajo.endsWith(ext))
  if (!extValida) {
    errorFormulario.value =
      'Formato no permitido. Adjunte un comprobante en formato PDF, JPG, PNG o WEBP.'
    limpiarArchivoSeleccionado()
    return
  }

  if (file.size <= 0) {
    errorFormulario.value = `El archivo "${file.name}" está vacío (0 bytes). Seleccione un comprobante válido.`
    limpiarArchivoSeleccionado()
    return
  }

  if (file.size > MAX_ARCHIVO_BYTES) {
    errorFormulario.value = `El archivo "${file.name}" pesa ${formatearTamanoArchivo(file.size)} y supera el tamaño máximo permitido de ${MAX_ARCHIVO_MB} MB.`
    limpiarArchivoSeleccionado()
    return
  }

  archivoSeleccionado.value = file
}

async function enviarSolicitud() {
  errorFormulario.value = ''
  if (!formSolicitud.value.id_personal) {
    errorFormulario.value = 'Debe seleccionar el funcionario solicitante.'
    return
  }
  if (!formSolicitud.value.fecha_inicio || !formSolicitud.value.fecha_fin) {
    errorFormulario.value = 'Debe especificar el período de fechas.'
    return
  }
  if (formSolicitud.value.fecha_fin < formSolicitud.value.fecha_inicio) {
    errorFormulario.value = 'La fecha de fin no puede ser anterior a la de inicio.'
    return
  }
  const motivoLimpio = formSolicitud.value.motivo.trim()
  if (motivoLimpio.length < 10 || motivoLimpio.length > 255) {
    errorFormulario.value =
      'El motivo de la solicitud debe tener entre 10 y 255 caracteres explicativos.'
    return
  }
  if (tipoSeleccionado.value?.requiereDocumento && !archivoSeleccionado.value) {
    errorFormulario.value = `El tipo "${tipoSeleccionado.value.nombre}" requiere adjuntar el comprobante obligatorio (${tipoSeleccionado.value.tipoDocumentoRequerido || 'PDF o imagen'}).`
    return
  }

  guardando.value = true
  try {
    const res = await justificacionStore.solicitarLicencia({
      ...formSolicitud.value,
      motivo: motivoLimpio,
      archivo: archivoSeleccionado.value,
    })
    if (res.success) {
      mostrarToast('Solicitud de justificación registrada exitosamente.')
      cerrarModales()
    } else {
      errorFormulario.value = res.error || 'Ocurrió un error al tramitar la solicitud.'
    }
  } finally {
    guardando.value = false
  }
}

function abrirDictamen(j) {
  if (!authStore.isDirectora) return
  justificacionSeleccionada.value = j
  observacionDictamen.value = ''
  errorDictamen.value = ''
  modalDictamenAbierto.value = true
}

async function emitirDictamen(decision) {
  if (!justificacionSeleccionada.value) return
  errorDictamen.value = ''
  const obs = observacionDictamen.value.trim()
  if (decision === 'Rechazada' && obs.length < 5) {
    errorDictamen.value = 'Para rechazar una solicitud debe escribir el motivo (mínimo 5 caracteres).'
    return
  }

  guardando.value = true
  try {
    const res = await justificacionStore.dictaminarLicencia(
      justificacionSeleccionada.value.id_justificacion,
      {
        decision,
        observacion:
          obs ||
          (decision === 'Aprobada'
            ? 'Licencia autorizada conforme a normativa institucional.'
            : ''),
        dictaminadoPor: authStore.userName,
      },
    )
    if (res.success) {
      const extra =
        decision === 'Aprobada' && res.diasJustificadosEnAsistencia > 0
          ? ` (${res.diasJustificadosEnAsistencia} día(s) justificados en asistencia)`
          : ''
      mostrarToast(`La solicitud fue marcada como ${decision}${extra}.`)
      cerrarModales()
    } else {
      errorDictamen.value = res.error || 'Error al emitir dictamen.'
    }
  } finally {
    guardando.value = false
  }
}

function solicitarCancelar(j) {
  justificacionSeleccionada.value = j
  modalCancelarAbierto.value = true
}

async function confirmarCancelar() {
  if (!justificacionSeleccionada.value) return
  guardando.value = true
  try {
    const res = await justificacionStore.cancelarLicencia(
      justificacionSeleccionada.value.id_justificacion,
    )
    if (res.success) {
      mostrarToast('Solicitud cancelada correctamente.')
      cerrarModales()
    } else {
      mostrarToast(res.error || 'No se pudo cancelar la solicitud.', 'error')
    }
  } finally {
    guardando.value = false
  }
}

async function verDocumento(j) {
  liberarPreviewAdjunto()
  justificacionSeleccionada.value = j
  modalDocAbierto.value = true

  if (!j.tiene_adjunto) return

  cargandoAdjunto.value = true
  try {
    const { blob, contentType, filename } = await justificacionStore.obtenerAdjunto(
      j.id_justificacion,
    )
    adjuntoPreviewUrl.value = URL.createObjectURL(blob)
    adjuntoContentType.value = contentType
    adjuntoFilename.value = filename || j.documento_adjunto || `justificacion_${j.id_justificacion}`
  } catch (err) {
    errorAdjunto.value =
      err?.message || 'No se pudo cargar la vista previa del documento adjunto.'
  } finally {
    cargandoAdjunto.value = false
  }
}

function descargarComprobante() {
  if (!adjuntoPreviewUrl.value) return
  const enlace = document.createElement('a')
  enlace.href = adjuntoPreviewUrl.value
  enlace.download = adjuntoFilename.value || 'comprobante_justificacion'
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
}

async function onSincronizar() {
  const res = await justificacionStore.sincronizar()
  if (res.success) {
    mostrarToast(
      `Sincronización completada. Se actualizaron ${res.modificados} estado(s) en la nómina.`,
    )
  } else {
    mostrarToast(res.error || 'Error al sincronizar estados.', 'error')
  }
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">

    <!-- 0. ENCABEZADO INSTITUCIONAL UNIFICADO Y BOTONES DE ACCIÓN                 -->
    <header class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <FileCheckIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">
                {{ authStore.isDocente ? 'Registro y Consultas' : 'Gestión Escolar' }}
              </span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">
                {{ authStore.isDirectora ? 'Dictamen y Autorización' : authStore.isDocente ? 'Trámites Docentes' : 'Registro Asistido' }}
              </span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Justificaciones y Licencias
            </h1>
            <p class="text-secondary small mb-0">
              U.E. José Ignacio de Sanjinés 1 • Trámite y dictamen formal de licencias con respaldo digitalizado del Magisterio.
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-shrink-0 flex-wrap">
          <AnimateIcon v-if="!authStore.isDocente" animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 rounded-3 px-3 py-2 fw-bold"
              :disabled="justificacionStore.sincronizando"
              @click="onSincronizar"
              title="Sincronizar estados laborales en nómina según licencias aprobadas vigentes"
            >
              <span v-if="justificacionStore.sincronizando" class="spinner-border spinner-border-sm me-1" role="status"></span>
              <RefreshCwIcon v-else :size="15" animation="rotate" />
              <span>Sincronizar Estados</span>
            </button>
          </AnimateIcon>

          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-primary d-flex align-items-center gap-2 rounded-3 px-3 py-2 fw-bold shadow-xs"
              @click="abrirModalSolicitud"
            >
              <CirclePlusIcon :size="16" />
              <span>Nueva Solicitud</span>
            </button>
          </AnimateIcon>
        </div>
      </div>
    </header>

    <!-- Barra de Métricas y KPIs -->
    <div class="row g-3">
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Total Trámites</div>
          <div class="fs-4 fw-bold text-primary">{{ justificacionStore.metricas.total }}</div>
          <small class="text-secondary">Expedientes registrados</small>
        </div>
      </div>
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Pendientes</div>
          <div class="fs-4 fw-bold text-warning">{{ justificacionStore.metricas.pendientes }}</div>
          <small class="text-secondary">En espera de Dirección</small>
        </div>
      </div>
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Activas Hoy</div>
          <div class="fs-4 fw-bold text-primary">{{ justificacionStore.metricas.activasHoy }}</div>
          <small class="text-secondary">Personal amparado</small>
        </div>
      </div>
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Aprobadas</div>
          <div class="fs-4 fw-bold text-success">{{ justificacionStore.metricas.aprobadas }}</div>
          <small class="text-secondary">Con dictamen favorable</small>
        </div>
      </div>
      <div class="col-12 col-lg-2-4 col-md-8">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Rechazadas</div>
          <div class="fs-4 fw-bold text-danger">{{ justificacionStore.metricas.rechazadas }}</div>
          <small class="text-secondary">Sin respaldo suficiente</small>
        </div>
      </div>
    </div>

    <!-- 1. PESTAÑAS DE ESTADO Y FILTRO DE BÚSQUEDA                                -->
    <div class="card border shadow-xs rounded-4 p-3 bg-body">
      <div class="row g-2 align-items-center justify-content-between">
        <!-- Pestañas Rápidas por Estado -->
        <div class="col-lg-7">
          <ul class="nav nav-pills gap-2">
            <li class="nav-item">
              <button
                type="button"
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Todos' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Todos'"
              >
                Todas ({{ justificacionStore.metricas.total }})
              </button>
            </li>
            <li class="nav-item">
              <button
                type="button"
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Pendiente' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Pendiente'"
              >
                Pendientes ({{ justificacionStore.metricas.pendientes }})
              </button>
            </li>
            <li class="nav-item">
              <button
                type="button"
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Aprobada' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Aprobada'"
              >
                Aprobadas ({{ justificacionStore.metricas.aprobadas }})
              </button>
            </li>
            <li class="nav-item">
              <button
                type="button"
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Rechazada' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Rechazada'"
              >
                Rechazadas ({{ justificacionStore.metricas.rechazadas }})
              </button>
            </li>
          </ul>
        </div>

        <!-- Buscador -->
        <div class="col-lg-5">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary text-secondary">
              <SearchIcon :size="14" />
            </span>
            <input
              v-model="justificacionStore.filtroTexto"
              type="text"
              class="form-control"
              placeholder="Buscar por funcionario, CI o motivo..."
            />
            <AnimateIcon v-if="justificacionStore.filtroTexto" animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-outline-secondary"
                @click="justificacionStore.filtroTexto = ''"
              >
                <XIcon :size="14" />
              </button>
            </AnimateIcon>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. TABLA DE EXPEDIENTES DE LICENCIAS                                      -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 25%">Funcionario</th>
              <th scope="col" style="width: 21%">Tipo de Licencia</th>
              <th scope="col" style="width: 18%">Período & Vigencia</th>
              <th scope="col" style="width: 12%">Respaldo</th>
              <th scope="col" style="width: 11%">Estado</th>
              <th scope="col" class="text-end pe-3" style="width: 13%">Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="justificacionStore.errorMessage && justificacionStore.justificaciones.length === 0">
              <td colspan="6" class="text-center py-5">
                <div class="alert alert-danger d-inline-flex flex-column align-items-center gap-2 mb-0 px-4 py-3" role="alert">
                  <span class="fw-semibold small">{{ justificacionStore.errorMessage }}</span>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger rounded-pill px-3"
                    @click="cargarDatosModulo"
                  >
                    Reintentar conexión
                  </button>
                </div>
              </td>
            </tr>

            <tr v-else-if="justificacionStore.cargando && justificacionStore.justificaciones.length === 0">
              <td colspan="6" class="text-center py-5 text-secondary">
                <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                <span class="small fw-semibold">Cargando trámites de justificación...</span>
              </td>
            </tr>

            <tr v-else-if="justificacionStore.justificacionesFiltradas.length === 0">
              <td colspan="6" class="text-center py-5 text-secondary">
                <FileCheckIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron trámites de justificación.</p>
              </td>
            </tr>

            <tr
              v-for="j in justificacionesPaginadas"
              :key="j.id_justificacion"
            >
              <!-- Funcionario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold small flex-shrink-0" style="width: 32px; height: 32px">
                    {{ j.funcionario?.iniciales || 'F' }}
                  </div>
                  <div class="text-truncate">
                    <span class="d-block fw-bold text-body small text-truncate">
                      {{ j.funcionario?.nombreCompleto }}
                    </span>
                    <small class="text-secondary" style="font-size: 0.72rem">
                      {{ j.funcionario?.nombreCargo }} • CI: {{ j.funcionario?.ci }}
                    </small>
                  </div>
                </div>
              </td>

              <!-- Tipo de Licencia -->
              <td>
                <span class="d-block fw-semibold text-body small">
                  {{ j.tipo_licencia?.nombre_tipo || 'Licencia General' }}
                </span>
                <small class="text-secondary text-truncate d-block" style="font-size: 0.72rem; max-width: 230px" :title="j.motivo">
                  Motivo: {{ j.motivo }}
                </small>
              </td>

              <!-- Período & Vigencia -->
              <td>
                <span class="d-block font-monospace small text-body fw-bold">
                  {{ j.fecha_inicio }} al {{ j.fecha_fin }}
                </span>
                <div class="d-flex align-items-center gap-2 mt-1">
                  <small class="text-secondary" style="font-size: 0.7rem">
                    {{ j.dias_solicitados }} día(s)
                  </small>
                  <span v-if="j.estaVigenteHoy" class="badge bg-primary rounded-pill" style="font-size: 0.6rem">
                    Vigente Hoy
                  </span>
                </div>
              </td>

              <!-- Respaldo Digital -->
              <td>
                <AnimateIcon v-if="j.tiene_adjunto" animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    type="button"
                    class="btn btn-xs btn-outline-secondary rounded-pill d-inline-flex align-items-center gap-1"
                    @click="verDocumento(j)"
                    title="Ver o descargar comprobante adjunto"
                  >
                    <PaperclipIcon :size="12" />
                    <span class="text-truncate" style="max-width: 90px">Ver Respaldo</span>
                  </button>
                </AnimateIcon>
                <span v-else class="text-secondary small fst-italic">Sin adjunto</span>
              </td>

              <!-- Estado (badge estático uniforme) -->
              <td>
                <span
                  class="badge rounded-pill"
                  :class="CLASES_ESTADO[j.varianteEstado] || CLASES_ESTADO.neutral"
                  style="font-size: 0.7rem"
                >
                  {{ j.estado }}
                </span>
              </td>

              <!-- Acción (RBAC estricto: solo Directora dictamina) -->
              <td class="text-end pe-3">
                <div class="d-inline-flex align-items-center gap-1">
                  <button
                    v-if="j.esPendiente && authStore.isDirectora"
                    type="button"
                    class="btn btn-xs btn-primary rounded-pill px-3 fw-bold"
                    @click="abrirDictamen(j)"
                  >
                    Dictaminar
                  </button>
                  <button
                    v-else-if="j.esPendiente && !authStore.isDirectora"
                    type="button"
                    class="btn btn-xs btn-outline-danger rounded-pill px-2"
                    @click="solicitarCancelar(j)"
                    title="Cancelar solicitud pendiente"
                  >
                    Cancelar
                  </button>
                  <button
                    v-else
                    type="button"
                    class="btn btn-xs btn-outline-secondary rounded-pill px-2"
                    @click="verDocumento(j)"
                  >
                    Ver Ficha
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination
        v-model:current-page="paginaJustificaciones"
        v-model:page-size="tamanoPaginaJustificaciones"
        :total-pages="totalPaginasJustificaciones"
        :total-items="totalJustificacionesPaginadas"
        :page-size-options="opcionesTamanoJustificaciones"
        item-label="trámites"
        aria-label="Paginación de justificaciones y licencias"
      />
    </div>

    <!-- MODAL 1: REGISTRO DE SOLICITUD DE LICENCIA                                -->
    <BsModal :model-value="modalSolicitudAbierto" @update:model-value="cerrarModales()" size="lg" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <div class="d-flex align-items-center gap-2">
          <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
            <CirclePlusIcon :size="20" animate />
          </div>
          <h5 class="modal-title fw-bold text-body">Nueva Solicitud de Licencia Institucional</h5>
        </div>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="modal-body p-4">
        <div v-if="errorFormulario" class="alert alert-danger py-2 small mb-3">
          {{ errorFormulario }}
        </div>

        <form @submit.prevent="enviarSolicitud">
          <div class="row g-3">
            <!-- Funcionario (si no es docente) -->
            <div v-if="!authStore.isDocente" class="col-md-6">
              <label class="form-label small fw-bold text-secondary">Funcionario Escolar *</label>
              <select v-model="formSolicitud.id_personal" class="form-select form-select-sm" required>
                <option
                  v-for="p in personalDisponible"
                  :key="p.id_personal"
                  :value="p.id_personal"
                >
                  {{ p.nombreCompleto }} ({{ p.nombreCargo }})
                </option>
              </select>
            </div>

            <!-- Tipo de Licencia -->
            <div :class="authStore.isDocente ? 'col-12' : 'col-md-6'">
              <label class="form-label small fw-bold text-secondary">Tipo de Licencia (Magisterio) *</label>
              <select
                v-model="formSolicitud.id_tipo_licencia"
                class="form-select form-select-sm"
                @change="onCambioTipoLicencia"
              >
                <option
                  v-for="t in justificacionStore.tiposLicencia"
                  :key="t.id"
                  :value="t.id"
                >
                  {{ t.diasSugeridos ? `${t.nombre} (${t.diasSugeridos} día(s) sugeridos)` : t.nombre }}
                </option>
              </select>
            </div>

            <!-- Fechas Inicio y Fin -->
            <div class="col-md-5">
              <label class="form-label small fw-bold text-secondary">Fecha de Inicio *</label>
              <input v-model="formSolicitud.fecha_inicio" type="date" class="form-control form-control-sm font-monospace" required />
            </div>
            <div class="col-md-5">
              <label class="form-label small fw-bold text-secondary">Fecha de Fin *</label>
              <input v-model="formSolicitud.fecha_fin" type="date" class="form-control form-control-sm font-monospace" required />
            </div>
            <div class="col-md-2 d-flex flex-column justify-content-end">
              <div class="p-2 rounded-3 bg-body-tertiary border text-center small fw-bold font-monospace">
                {{ diasCalculados > 0 ? `${diasCalculados} día(s)` : '—' }}
              </div>
            </div>

            <!-- Motivo -->
            <div class="col-12">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <label class="form-label small fw-bold text-secondary mb-0">Motivo Detallado de la Justificación *</label>
                <small class="text-secondary font-monospace" style="font-size: 0.7rem">
                  {{ formSolicitud.motivo.trim().length }} / 255
                </small>
              </div>
              <textarea
                v-model="formSolicitud.motivo"
                rows="3"
                maxlength="255"
                class="form-control form-control-sm"
                placeholder="Describa la causa de la licencia o inasistencia (mínimo 10 caracteres)..."
                required
              ></textarea>
            </div>

            <!-- Documento Probatorio Real (multipart/form-data) -->
            <div class="col-12">
              <div class="p-3 rounded-3 bg-body-tertiary border">
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                  <label class="form-label small fw-bold text-secondary d-flex align-items-center gap-2 mb-0">
                    <PaperclipIcon :size="15" />
                    <span>Comprobante de Respaldo:</span>
                  </label>
                  <div class="d-flex align-items-center gap-1 flex-wrap">
                    <span
                      class="badge rounded-pill bg-body text-secondary border"
                      style="font-size: 0.68rem"
                    >
                      Máx. {{ MAX_ARCHIVO_MB }} MB
                    </span>
                    <span
                      class="badge rounded-pill"
                      :class="
                        tipoSeleccionado?.requiereDocumento
                          ? 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25'
                          : 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25'
                      "
                      style="font-size: 0.68rem"
                    >
                      {{ tipoSeleccionado?.requiereDocumento ? 'Adjunto Obligatorio' : 'Adjunto Opcional' }}
                    </span>
                  </div>
                </div>
                <div class="small text-body fw-semibold mb-2">
                  {{ formSolicitud.tipo_documento }}
                </div>

                <div class="input-group input-group-sm">
                  <input
                    ref="archivoInputRef"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                    class="form-control"
                    @change="onArchivoSeleccionado"
                  />
                  <button
                    v-if="archivoSeleccionado"
                    type="button"
                    class="btn btn-outline-secondary d-inline-flex align-items-center"
                    title="Quitar archivo seleccionado"
                    @click="limpiarArchivoSeleccionado"
                  >
                    <XIcon :size="14" />
                  </button>
                </div>
                <small class="text-secondary d-block mt-1" style="font-size: 0.72rem">
                  <template v-if="archivoSeleccionado">
                    Archivo listo: <strong>{{ archivoSeleccionado.name }}</strong> ({{ formatearTamanoArchivo(archivoSeleccionado.size) }} de {{ MAX_ARCHIVO_MB }} MB máx.)
                  </template>
                  <template v-else>
                    Formatos permitidos: PDF, JPG, PNG o WEBP (tamaño máximo: {{ MAX_ARCHIVO_MB }} MB).
                  </template>
                </small>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-sm btn-primary rounded-pill px-4 fw-bold"
          :disabled="guardando"
          @click="enviarSolicitud"
        >
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1" role="status"></span>
          <span>Tramitar Solicitud</span>
        </button>
      </div>
    </BsModal>

    <!-- MODAL 2: DICTAMEN DE DIRECCIÓN (EXCLUSIVO DIRECTORA)                      -->
    <BsModal :model-value="modalDictamenAbierto && justificacionSeleccionada" @update:model-value="cerrarModales()" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <div class="d-flex align-items-center gap-2">
          <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
            <ShieldCheckIcon :size="20" animate />
          </div>
          <h5 class="modal-title fw-bold text-body">Dictamen de Dirección Institucional</h5>
        </div>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="modal-body p-4">
        <div v-if="errorDictamen" class="alert alert-danger py-2 small mb-3">
          {{ errorDictamen }}
        </div>

        <div class="p-3 rounded-3 bg-body-tertiary border mb-3">
          <h6 class="fw-bold mb-1 text-body">{{ justificacionSeleccionada.funcionario?.nombreCompleto }}</h6>
          <div class="small text-secondary mb-2">{{ justificacionSeleccionada.funcionario?.nombreCargo }}</div>
          <div class="small">
            <strong>Tipo:</strong> {{ justificacionSeleccionada.tipo_licencia?.nombre_tipo }}
          </div>
          <div class="small">
            <strong>Período:</strong> {{ justificacionSeleccionada.fecha_inicio }} al {{ justificacionSeleccionada.fecha_fin }} ({{ justificacionSeleccionada.dias_solicitados }} día(s))
          </div>
          <div class="small mt-1">
            <strong>Motivo:</strong> {{ justificacionSeleccionada.motivo }}
          </div>
        </div>

        <div class="mb-2">
          <label class="form-label small fw-bold text-secondary">Observación o Fundamentación del Dictamen:</label>
          <textarea
            v-model="observacionDictamen"
            rows="2"
            maxlength="255"
            class="form-control form-control-sm"
            placeholder="Obligatorio si rechaza (mínimo 5 caracteres)..."
          ></textarea>
        </div>
      </div>

      <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4 d-flex justify-content-between">
        <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
          <button
            type="button"
            class="btn btn-sm btn-danger rounded-pill px-3 fw-bold"
            :disabled="guardando"
            @click="emitirDictamen('Rechazada')"
          >
            <CircleXIcon :size="15" class="me-1" />
            <span>Rechazar</span>
          </button>
        </AnimateIcon>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
            Cancelar
          </button>
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-success rounded-pill px-4 fw-bold"
              :disabled="guardando"
              @click="emitirDictamen('Aprobada')"
            >
              <CircleCheckIcon :size="15" class="me-1" />
              <span>Aprobar Licencia</span>
            </button>
          </AnimateIcon>
        </div>
      </div>
    </BsModal>

    <!-- MODAL 3: FICHA Y VISOR REAL DE COMPROBANTE ADJUNTO                        -->
    <BsModal :model-value="modalDocAbierto && justificacionSeleccionada" @update:model-value="cerrarModales()" size="lg" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <h5 class="modal-title fw-bold text-body">Ficha y Respaldo de Justificación</h5>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="modal-body p-4">
        <div class="p-3 rounded-3 bg-body-tertiary border mb-3 small">
          <div class="row g-2">
            <div class="col-md-6">
              <span class="text-secondary d-block">Funcionario:</span>
              <strong>{{ justificacionSeleccionada.funcionario?.nombreCompleto }}</strong>
            </div>
            <div class="col-md-6">
              <span class="text-secondary d-block">Tipo y Estado:</span>
              <strong>{{ justificacionSeleccionada.tipo_licencia?.nombre_tipo }}</strong>
              <span
                class="badge rounded-pill ms-2"
                :class="CLASES_ESTADO[justificacionSeleccionada.varianteEstado] || CLASES_ESTADO.neutral"
                style="font-size: 0.68rem"
              >
                {{ justificacionSeleccionada.estado }}
              </span>
            </div>
            <div class="col-md-6">
              <span class="text-secondary d-block">Período:</span>
              <strong class="font-monospace">
                {{ justificacionSeleccionada.fecha_inicio }} al {{ justificacionSeleccionada.fecha_fin }} ({{ justificacionSeleccionada.dias_solicitados }} día(s))
              </strong>
            </div>
            <div class="col-md-6">
              <span class="text-secondary d-block">Fecha de Solicitud:</span>
              <strong class="font-monospace">{{ justificacionSeleccionada.fecha_solicitud }}</strong>
            </div>
            <div class="col-12">
              <span class="text-secondary d-block">Motivo:</span>
              <span>{{ justificacionSeleccionada.motivo }}</span>
            </div>
            <template v-if="justificacionSeleccionada.dictaminado_por || justificacionSeleccionada.observacion_dictamen">
              <div class="col-12 border-top pt-2 mt-1">
                <span class="text-secondary d-block">Resolución de Dirección ({{ justificacionSeleccionada.dictaminado_por || 'Dirección' }} • {{ justificacionSeleccionada.fecha_dictamen || 'Registrada' }}):</span>
                <strong>{{ justificacionSeleccionada.observacion_dictamen || 'Sin observaciones adicionales.' }}</strong>
              </div>
            </template>
          </div>
        </div>

        <!-- Visor real del archivo adjunto -->
        <div class="rounded-4 border bg-body-tertiary p-3 text-center">
          <div v-if="!justificacionSeleccionada.tiene_adjunto" class="py-4 text-secondary small">
            <FileTextIcon :size="36" class="opacity-50 mb-2" />
            <p class="mb-0">Esta solicitud fue registrada sin archivo adjunto.</p>
          </div>

          <div v-else-if="cargandoAdjunto" class="py-5 text-secondary small">
            <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
            <span>Cargando comprobante adjunto...</span>
          </div>

          <div v-else-if="errorAdjunto" class="alert alert-warning mb-0 small">
            {{ errorAdjunto }}
          </div>

          <template v-else-if="adjuntoPreviewUrl">
            <img
              v-if="adjuntoContentType.startsWith('image/')"
              :src="adjuntoPreviewUrl"
              alt="Comprobante adjunto"
              class="img-fluid rounded-3 border"
              style="max-height: 420px; object-fit: contain"
            />
            <iframe
              v-else-if="adjuntoContentType === 'application/pdf'"
              :src="adjuntoPreviewUrl"
              title="Vista previa del comprobante PDF"
              class="w-100 rounded-3 border bg-white"
              style="height: 420px"
            ></iframe>
            <div v-else class="py-4">
              <FileTextIcon :size="44" class="text-primary mb-2" />
              <div class="fw-bold small">{{ adjuntoFilename }}</div>
              <small class="text-secondary">Use el botón Descargar para abrir este archivo.</small>
            </div>
          </template>
        </div>
      </div>

      <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4 d-flex justify-content-between">
        <div>
          <button
            v-if="adjuntoPreviewUrl"
            type="button"
            class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-2"
            @click="descargarComprobante"
          >
            <DownloadIcon :size="15" />
            <span>Descargar Adjunto</span>
          </button>
        </div>
        <button type="button" class="btn btn-sm btn-secondary rounded-pill px-4" @click="cerrarModales">
          Cerrar
        </button>
      </div>
    </BsModal>

    <!-- MODAL 4: CONFIRMAR CANCELACIÓN DE SOLICITUD PENDIENTE                     -->
    <BsModal :model-value="modalCancelarAbierto && justificacionSeleccionada" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
      <div class="p-3 rounded-circle bg-danger bg-opacity-10 text-danger d-inline-flex mx-auto mb-3">
        <CircleXIcon :size="32" animate />
      </div>
      <h5 class="fw-bold mb-1 text-body">¿Cancelar esta solicitud?</h5>
      <p class="text-secondary small mb-4">
        La solicitud de <strong>{{ justificacionSeleccionada.tipo_licencia?.nombre_tipo }}</strong> ({{ justificacionSeleccionada.fecha_inicio }} al {{ justificacionSeleccionada.fecha_fin }}) pasará a estado <strong>Cancelada</strong>.
      </p>
      <div class="d-flex gap-2 justify-content-center">
        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
          Volver
        </button>
        <button
          type="button"
          class="btn btn-sm btn-danger rounded-pill px-3 fw-bold"
          :disabled="guardando"
          @click="confirmarCancelar"
        >
          Confirmar Cancelación
        </button>
      </div>
    </BsModal>
  </div>
</template>

<style scoped>
.btn-xs {
  font-size: 0.72rem;
  padding: 0.2rem 0.5rem;
}
.col-lg-2-4 {
  flex: 0 0 auto;
  width: 20%;
}
@media (max-width: 991.98px) {
  .col-lg-2-4 {
    width: 50%;
  }
}
</style>
