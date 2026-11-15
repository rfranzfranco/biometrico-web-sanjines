<script setup>
import BsModal from '../components/BsModal.vue'
import { useToast } from '../composables/useToast'
import { ref, computed, onMounted } from 'vue'
import { useJustificacionStore } from '../stores/justificacionStore'
import { usePersonalStore } from '../stores/personalStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  CircleCheckIcon,
  CirclePlusIcon,
  CircleXIcon,
  FileCheckIcon,
  FileTextIcon,
  PaperclipIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
} from '../components/animate-ui/icons'

const justificacionStore = useJustificacionStore()
const personalStore = usePersonalStore()
const authStore = useAuthStore()

// Modales reactivos
const modalSolicitudAbierto = ref(false)
const modalDictamenAbierto = ref(false)
const modalDocAbierto = ref(false)

const justificacionSeleccionada = ref(null)
const observacionDictamen = ref('')
const errorFormulario = ref('')
const guardando = ref(false)


const { mostrarToast } = useToast()

// Formulario de Solicitud
const formSolicitud = ref({
  id_personal: null,
  id_tipo_licencia: 1,
  fecha_inicio: '',
  fecha_fin: '',
  motivo: '',
  tipo_documento: 'Certificado Médico CNS / Formulario AVC-04',
  documento_adjunto: 'Certificado_Medico_CNS.pdf',
})

onMounted(async () => {
  await personalStore.cargarPersonal()
  await justificacionStore.cargarJustificaciones()
})

const tipoSeleccionado = computed(() => {
  return justificacionStore.tiposLicencia.find(
    (t) => t.id === Number(formSolicitud.value.id_tipo_licencia),
  )
})

function abrirModalSolicitud() {
  errorFormulario.value = ''
  const hoy = justificacionStore.fechaHoyISO()

  let idPersonalInicial = null
  if (authStore.isDocente && authStore.user?.id_personal) {
    idPersonalInicial = Number(authStore.user.id_personal)
  } else if (personalStore.personalList.length > 0) {
    idPersonalInicial = personalStore.personalList[0].id_personal
  }

  formSolicitud.value = {
    id_personal: idPersonalInicial,
    id_tipo_licencia: 1,
    fecha_inicio: hoy,
    fecha_fin: hoy,
    motivo: '',
    tipo_documento: 'Certificado Médico CNS / Formulario AVC-04',
    documento_adjunto: 'Certificado_Medico_CNS.pdf',
  }

  modalSolicitudAbierto.value = true
}

function onCambioTipoLicencia() {
  if (tipoSeleccionado.value) {
    formSolicitud.value.tipo_documento = tipoSeleccionado.value.tipoDocumentoRequerido
    formSolicitud.value.documento_adjunto = `${tipoSeleccionado.value.codigo}_Documento_Respaldo.pdf`
  }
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
  if (!formSolicitud.value.motivo || formSolicitud.value.motivo.trim().length < 8) {
    errorFormulario.value = 'El motivo de la solicitud debe ser descriptivo (mínimo 8 caracteres).'
    return
  }

  guardando.value = true
  try {
    const res = await justificacionStore.solicitarLicencia(formSolicitud.value)
    if (res.success) {
      mostrarToast('¡Solicitud de justificación tramitada exitosamente!')
      modalSolicitudAbierto.value = false
    } else {
      errorFormulario.value = res.error || 'Ocurrió un error al tramitar.'
    }
  } finally {
    guardando.value = false
  }
}

function abrirDictamen(j) {
  justificacionSeleccionada.value = j
  observacionDictamen.value = ''
  modalDictamenAbierto.value = true
}

async function emitirDictamen(decision) {
  if (!justificacionSeleccionada.value) return
  guardando.value = true
  try {
    const res = await justificacionStore.dictaminarLicencia(
      justificacionSeleccionada.value.id_justificacion,
      {
        decision,
        observacion: observacionDictamen.value || (decision === 'Aprobada' ? 'Licencia debidamente justificada conforme a normativa distrital.' : 'Documentación probatoria insuficiente.'),
        dictaminadoPor: authStore.userName,
      },
    )
    if (res.success) {
      mostrarToast(`La solicitud ha sido dictaminada como: ${decision}.`)
      modalDictamenAbierto.value = false
      justificacionSeleccionada.value = null
    } else {
      mostrarToast(res.error || 'Error al emitir dictamen.', 'error')
    }
  } finally {
    guardando.value = false
  }
}

function verDocumento(j) {
  justificacionSeleccionada.value = j
  modalDocAbierto.value = true
}

async function onSincronizar() {
  const res = await justificacionStore.sincronizar()
  if (res.success) {
    mostrarToast(`Sincronización completada. Se actualizaron ${res.modificados} estados en la nómina.`)
  } else {
    mostrarToast('Error al sincronizar estados.', 'error')
  }
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">

    <!-- ========================================================================= -->
    <!-- 0. ENCABEZADO INSTITUCIONAL UNIFICADO Y BOTONES DE ACCIÓN                 -->
    <!-- ========================================================================= -->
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

        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <AnimateIcon v-if="!authStore.isDocente" animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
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

    <!-- ========================================================================= -->
    <!-- 1. PESTAÑAS DE ESTADO Y FILTRO DE BÚSQUEDA                                -->
    <!-- ========================================================================= -->
    <div class="card border shadow-xs rounded-4 p-3 bg-body">
      <div class="row g-2 align-items-center justify-content-between">
        <!-- Pestañas Rápidas por Estado -->
        <div class="col-md-7">
          <ul class="nav nav-pills gap-2">
            <li class="nav-item">
              <button
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Todos' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Todos'"
              >
                Todas ({{ justificacionStore.metricas.total }})
              </button>
            </li>
            <li class="nav-item">
              <button
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Pendiente' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Pendiente'"
              >
                Pendientes ({{ justificacionStore.metricas.pendientes }})
              </button>
            </li>
            <li class="nav-item">
              <button
                class="nav-link btn btn-sm rounded-pill px-3"
                :class="justificacionStore.filtroEstado === 'Aprobada' ? 'active' : 'text-body'"
                @click="justificacionStore.filtroEstado = 'Aprobada'"
              >
                Aprobadas ({{ justificacionStore.metricas.aprobadas }})
              </button>
            </li>
            <li class="nav-item">
              <button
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
        <div class="col-md-5">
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
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- 2. TABLA DE EXPEDIENTES DE LICENCIAS                                      -->
    <!-- ========================================================================= -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 26%">Funcionario</th>
              <th scope="col" style="width: 20%">Tipo de Licencia</th>
              <th scope="col" style="width: 18%">Período & Vigencia</th>
              <th scope="col" style="width: 12%">Respaldo</th>
              <th scope="col" style="width: 12%">Estado</th>
              <th scope="col" class="text-end pe-3" style="width: 12%">Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="justificacionStore.justificacionesFiltradas.length === 0">
              <td colspan="6" class="text-center py-5 text-secondary">
                <FileCheckIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron trámites de justificación.</p>
              </td>
            </tr>

            <tr
              v-for="j in justificacionStore.justificacionesFiltradas"
              :key="j.id_justificacion"
            >
              <!-- Funcionario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-2">
                  <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold small flex-shrink-0" style="width: 32px; height: 32px">
                    {{ j.funcionario?.nombres?.charAt(0) || 'F' }}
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
                <small class="text-secondary text-truncate d-block" style="font-size: 0.72rem">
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
                <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    class="btn btn-xs btn-outline-secondary rounded-pill d-inline-flex align-items-center gap-1"
                    @click="verDocumento(j)"
                    title="Ver documento digitalizado adjunto"
                  >
                    <PaperclipIcon :size="12" />
                    <span class="text-truncate" style="max-width: 90px">PDF Adjunto</span>
                  </button>
                </AnimateIcon>
              </td>

              <!-- Estado -->
              <td>
                <span
                  class="badge rounded-pill text-uppercase"
                  :class="{
                    'bg-warning-subtle text-warning-emphasis border border-warning-subtle': j.esPendiente,
                    'bg-success-subtle text-success-emphasis border border-success-subtle': j.esAprobada,
                    'bg-danger-subtle text-danger-emphasis border border-danger-subtle': j.esRechazada,
                    'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle': j.esCancelada,
                  }"
                  style="font-size: 0.7rem"
                >
                  {{ j.estado }}
                </span>
              </td>

              <!-- Acción -->
              <td class="text-end pe-3">
                <button
                  v-if="j.esPendiente && (authStore.isDirectora || authStore.isAdmin)"
                  class="btn btn-xs btn-primary rounded-pill px-3 fw-bold"
                  @click="abrirDictamen(j)"
                >
                  Dictaminar
                </button>
                <button
                  v-else-if="j.esPendiente && authStore.isDocente"
                  class="btn btn-xs btn-outline-danger rounded-pill px-2"
                  @click="justificacionStore.cancelarLicencia(j.id_justificacion)"
                  title="Cancelar mi solicitud"
                >
                  Cancelar
                </button>
                <button
                  v-else
                  class="btn btn-xs btn-outline-secondary rounded-pill px-2"
                  @click="verDocumento(j)"
                >
                  Ver Ficha
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- MODAL 1: REGISTRO DE SOLICITUD DE LICENCIA                                -->
    <!-- ========================================================================= -->
    <BsModal :model-value="modalSolicitudAbierto" @update:model-value="modalSolicitudAbierto = false" size="lg" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
            <div class="d-flex align-items-center gap-2">
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <CirclePlusIcon :size="20" animate />
              </div>
              <h5 class="modal-title fw-bold text-body">Nueva Solicitud de Licencia Institucional</h5>
            </div>
            <button type="button" class="btn-close" @click="modalSolicitudAbierto = false"></button>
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
                      v-for="p in personalStore.personalList"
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
                      {{ t.nombre }} (Máx. {{ t.diasMaximos }} días)
                    </option>
                  </select>
                </div>

                <!-- Fechas Inicio y Fin -->
                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Fecha de Inicio *</label>
                  <input v-model="formSolicitud.fecha_inicio" type="date" class="form-control form-control-sm font-monospace" required />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Fecha de Fin *</label>
                  <input v-model="formSolicitud.fecha_fin" type="date" class="form-control form-control-sm font-monospace" required />
                </div>

                <!-- Motivo -->
                <div class="col-12">
                  <label class="form-label small fw-bold text-secondary">Motivo Detallado de la Justificación *</label>
                  <textarea
                    v-model="formSolicitud.motivo"
                    rows="3"
                    class="form-control form-control-sm"
                    placeholder="Describa la causa de la inasistencia o retraso amparado por el reglamento..."
                    required
                  ></textarea>
                </div>

                <!-- Documento Probatorio -->
                <div class="col-12">
                  <div class="p-3 rounded-3 bg-body-tertiary border">
                    <label class="form-label small fw-bold text-secondary d-flex align-items-center gap-2 mb-1">
                      <PaperclipIcon :size="15" />
                      <span>Documento Probatorio Requerido:</span>
                    </label>
                    <div class="small text-body fw-semibold mb-2">
                      {{ formSolicitud.tipo_documento }}
                    </div>
                    <div class="input-group input-group-sm">
                      <span class="input-group-text bg-body text-secondary">Archivo:</span>
                      <input
                        v-model="formSolicitud.documento_adjunto"
                        type="text"
                        class="form-control font-monospace"
                        placeholder="Nombre_Archivo_Adjunto.pdf"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>

          <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="modalSolicitudAbierto = false">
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

    <!-- ========================================================================= -->
    <!-- MODAL 2: DICTAMEN DE DIRECCIÓN (APROBAR / RECHAZAR)                       -->
    <!-- ========================================================================= -->
    <BsModal :model-value="modalDictamenAbierto && justificacionSeleccionada" @update:model-value="modalDictamenAbierto = false" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
            <div class="d-flex align-items-center gap-2">
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <ShieldCheckIcon :size="20" animate />
              </div>
              <h5 class="modal-title fw-bold text-body">Dictamen de Dirección Institucional</h5>
            </div>
            <button type="button" class="btn-close" @click="modalDictamenAbierto = false"></button>
          </div>

          <div class="modal-body p-4">
            <div class="p-3 rounded-3 bg-body-tertiary border mb-3">
              <h6 class="fw-bold mb-1 text-body">{{ justificacionSeleccionada.funcionario?.nombreCompleto }}</h6>
              <div class="small text-secondary mb-2">{{ justificacionSeleccionada.funcionario?.nombreCargo }}</div>
              <div class="small">
                <strong>Tipo:</strong> {{ justificacionSeleccionada.tipo_licencia?.nombre_tipo }}
              </div>
              <div class="small">
                <strong>Período:</strong> {{ justificacionSeleccionada.fecha_inicio }} al {{ justificacionSeleccionada.fecha_fin }} ({{ justificacionSeleccionada.dias_solicitados }} días)
              </div>
              <div class="small mt-1">
                <strong>Motivo:</strong> {{ justificacionSeleccionada.motivo }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-bold text-secondary">Observación o Fundamentación del Dictamen:</label>
              <textarea
                v-model="observacionDictamen"
                rows="2"
                class="form-control form-control-sm"
                placeholder="Indique la justificación formal del dictamen..."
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
              <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="modalDictamenAbierto = false">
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

    <!-- ========================================================================= -->
    <!-- MODAL 3: VISOR DE DOCUMENTO DIGITALIZADO PROBATORIO                       -->
    <!-- ========================================================================= -->
    <BsModal :model-value="modalDocAbierto && justificacionSeleccionada" @update:model-value="modalDocAbierto = false" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
            <h5 class="modal-title fw-bold text-body">Documento Adjunto de Respaldo</h5>
            <button type="button" class="btn-close" @click="modalDocAbierto = false"></button>
          </div>

          <div class="modal-body p-4 text-center">
            <div class="p-4 rounded-4 bg-body-tertiary border mb-3">
              <FileTextIcon :size="48" animate class="text-primary mb-2" />
              <h6 class="fw-bold text-body mb-1">{{ justificacionSeleccionada.documento_adjunto || 'Documento_Respaldo.pdf' }}</h6>
              <small class="text-secondary d-block mb-3">Formato PDF digitalizado • Respaldo oficial DDE Oruro</small>
              <div class="badge bg-success">Verificación Digital Válida</div>
            </div>
            <p class="small text-secondary mb-0">
              Adjunto registrado para el trámite de {{ justificacionSeleccionada.funcionario?.nombreCompleto }}.
            </p>
          </div>

          <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
            <button type="button" class="btn btn-sm btn-secondary rounded-pill px-4" @click="modalDocAbierto = false">
              Cerrar Visor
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
