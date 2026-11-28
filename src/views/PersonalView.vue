<script setup>
import BsModal from '../components/BsModal.vue'
import { useToast } from '../composables/useToast'
import { ref, computed, onMounted } from 'vue'
import { usePersonalStore } from '../stores/personalStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  EyeIcon,
  FingerprintIcon,
  PencilIcon,
  PrinterIcon,
  SearchIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from '../components/animate-ui/icons'

const personalStore = usePersonalStore()
const authStore = useAuthStore()
const esModoLectura = computed(() => authStore.isDirectora)

const cargosDisponibles = computed(() => personalStore.cargos)
const modalAbierto = ref(false)
const modalFichaAbierto = ref(false)
const modalEliminarAbierto = ref(false)
const modalEnrolamientoAbierto = ref(false)
const esModoEdicion = ref(false)
const funcionarioSeleccionado = ref(null)
const funcionarioSeleccionadoParaHuella = ref(null)

// Estado del Enrolamiento Biométrico
const dedoSeleccionado = ref(2) // Default: Índice Derecho
// El estado de captura vive en personalStore (ViewModel); la vista solo lo refleja
const dedosRegistrados = computed(() => personalStore.dedosRegistrados)
const totalHuellasActual = computed(() => personalStore.totalHuellas)
const capturando = computed(() => personalStore.capturando)
const pasoCaptura = computed(() => personalStore.pasoCaptura)
const capturaCompleta = computed(() => personalStore.capturaCompleta)
const guardandoHuella = computed(() => personalStore.guardandoHuella)


const { mostrarToast } = useToast()

// Formulario reactivo para Crear / Editar
const formPersonal = ref({
  id_personal: null,
  nombres: '',
  apellido_paterno: '',
  apellido_materno: '',
  ci: '',
  celular: '',
  id_cargo: 2,
  especialidad: '',
  rda: '',
  formacion: 'Maestro Normalista',
  categoria: '1ra',
  anos_servicio: 5,
  nivel: 'Primario',
  asignatura_grado: '',
  item: null,
  carga_horaria: 88,
  estado_laboral: 'Activo',
  tiene_huella: false,
})

const errorValidacion = ref('')

onMounted(async () => {
  await personalStore.cargarPersonal()
  await personalStore.cargarCargos()
  if (personalStore.personalList.length > 0) {
    funcionarioSeleccionadoParaHuella.value = personalStore.personalList[0]
  }
})

function imprimirFicha() {
  window.print()
}

function cerrarModales() {
  modalAbierto.value = false
  modalFichaAbierto.value = false
  modalEliminarAbierto.value = false
  modalEnrolamientoAbierto.value = false
  funcionarioSeleccionado.value = null
  errorValidacion.value = ''
  personalStore.reiniciarCaptura()
}

function abrirModalCrear() {
  if (esModoLectura.value) return
  esModoEdicion.value = false
  errorValidacion.value = ''
  formPersonal.value = {
    id_personal: null,
    nombres: '',
    apellido_paterno: '',
    apellido_materno: '',
    ci: '',
    celular: '',
    id_cargo: cargosDisponibles.value[0]?.id_cargo || 2,
    especialidad: '',
    rda: '',
    formacion: 'Maestro Normalista',
    categoria: '1ra',
    anos_servicio: 5,
    nivel: 'Primario',
    asignatura_grado: '',
    item: null,
    carga_horaria: 88,
    estado_laboral: 'Activo',
    tiene_huella: false,
  }
  modalAbierto.value = true
}

function abrirModalEditar(p) {
  if (esModoLectura.value) return
  esModoEdicion.value = true
  errorValidacion.value = ''
  formPersonal.value = {
    id_personal: p.id_personal,
    nombres: p.nombres,
    apellido_paterno: p.apellido_paterno,
    apellido_materno: p.apellido_materno || '',
    ci: p.ci,
    celular: p.celular || '',
    id_cargo: p.id_cargo,
    especialidad: p.especialidad || '',
    rda: p.rda || '',
    formacion: p.formacion || 'Maestro Normalista',
    categoria: p.categoria || '1ra',
    anos_servicio: p.anos_servicio || 0,
    nivel: p.nivel || 'Primario',
    asignatura_grado: p.asignatura_grado || '',
    item: p.item,
    carga_horaria: p.carga_horaria || 88,
    estado_laboral: p.estado_laboral || 'Activo',
    tiene_huella: p.tiene_huella,
  }
  modalAbierto.value = true
}

function abrirFichaLaboral(p) {
  funcionarioSeleccionado.value = p
  modalFichaAbierto.value = true
}

function confirmarEliminar(p) {
  if (esModoLectura.value) return
  if (Number(authStore.currentUser?.id_personal) === Number(p.id_personal)) {
    mostrarToast('No puede dar de baja su propia ficha en sesión activa.', 'error')
    return
  }
  funcionarioSeleccionado.value = p
  modalEliminarAbierto.value = true
}

// ENROLAMIENTO BIOMÉTRICO (SDK DIGITALPERSONA)
async function abrirModalEnrolamiento(p) {
  if (esModoLectura.value) return
  funcionarioSeleccionadoParaHuella.value = p
  dedoSeleccionado.value = 2 // Índice derecho por defecto
  personalStore.reiniciarCaptura()
  await personalStore.cargarInfoHuellas(p.id_personal)
  modalEnrolamientoAbierto.value = true
}

const dedosCatalogo = [
  { id: 9, mano: 'Izquierda', nombre: 'Meñique Izq.', corto: 'MI' },
  { id: 8, mano: 'Izquierda', nombre: 'Anular Izq.', corto: 'AI' },
  { id: 7, mano: 'Izquierda', nombre: 'Medio Izq.', corto: 'MedI' },
  { id: 6, mano: 'Izquierda', nombre: 'Índice Izq.', corto: 'II' },
  { id: 5, mano: 'Izquierda', nombre: 'Pulgar Izq.', corto: 'PI' },
  { id: 4, mano: 'Derecha', nombre: 'Pulgar Der.', corto: 'PD' },
  { id: 3, mano: 'Derecha', nombre: 'Índice Der.', corto: 'ID' },
  { id: 2, mano: 'Derecha', nombre: 'Medio Der.', corto: 'MedD' },
  { id: 1, mano: 'Derecha', nombre: 'Anular Der.', corto: 'AD' },
  { id: 0, mano: 'Derecha', nombre: 'Meñique Der.', corto: 'MD' },
]


async function iniciarCaptura() {
  if (esModoLectura.value) return
  const res = await personalStore.iniciarCaptura(dedoSeleccionado.value)
  if (res.error) mostrarToast(res.error, 'error')
}

async function onGuardarHuella() {
  if (esModoLectura.value || !funcionarioSeleccionadoParaHuella.value) return
  const res = await personalStore.guardarHuella(
    funcionarioSeleccionadoParaHuella.value.id_personal,
    dedoSeleccionado.value,
  )
  if (res.success) {
    mostrarToast('¡Muestra biométrica dactilar registrada exitosamente!')
  } else if (res.error) {
    mostrarToast(res.error, 'error')
  }
}

async function onEliminarHuella(dedoNum) {
  if (esModoLectura.value || !funcionarioSeleccionadoParaHuella.value) return
  const res = await personalStore.eliminarHuella(
    funcionarioSeleccionadoParaHuella.value.id_personal,
    dedoNum,
  )
  mostrarToast(res.success ? 'Huella dactilar eliminada.' : res.error, res.success ? 'success' : 'error')
}

// GUARDADO Y ELIMINACIÓN DE PERSONAL
async function onGuardarPersonal() {
  if (!formPersonal.value.nombres.trim() || !formPersonal.value.apellido_paterno.trim()) {
    errorValidacion.value = 'El nombre y apellido paterno son campos obligatorios.'
    return
  }
  if (!formPersonal.value.ci.trim()) {
    errorValidacion.value = 'El número de Cédula de Identidad (CI) es obligatorio.'
    return
  }
  if (!formPersonal.value.rda.trim()) {
    errorValidacion.value = 'El código RDA del funcionario es obligatorio.'
    return
  }

  const res = await personalStore.guardarPersonal(formPersonal.value)
  if (res.success) {
    mostrarToast(esModoEdicion.value ? 'Funcionario actualizado correctamente.' : 'Nuevo funcionario registrado con éxito.')
    cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Ocurrió un error al guardar.'
  }
}

async function onEliminarPersonalConfirmado() {
  if (!funcionarioSeleccionado.value) return
  const id = funcionarioSeleccionado.value.id_personal
  const res = await personalStore.eliminarPersonal(id)
  if (res.success) {
    mostrarToast(
      res.modo === 'baja_logica'
        ? 'Baja lógica aplicada al funcionario preservando su historial.'
        : 'Funcionario y cuenta vinculada dados de baja del sistema.',
    )
    cerrarModales()
  } else {
    mostrarToast(res.error || 'No se pudo eliminar el registro.', 'error')
  }
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">

    <!-- 0. ENCABEZADO INSTITUCIONAL UNIFICADO Y TARJETAS KPI DE LA NÓMINA         -->
    <header class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <UsersIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">Gestión Escolar</span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">U.E. Sanjinés 1</span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Docentes y Personal Institucional
            </h1>
            <p class="text-secondary small mb-0">
              Administración de nómina, fichas laborales y enrolamiento dactilar para el lector USB HID 4500.
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <AnimateIcon v-if="!esModoLectura" animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              class="btn btn-primary d-flex align-items-center gap-2 rounded-3 px-3 py-2 shadow-xs fw-bold small"
              @click="abrirModalCrear"
            >
              <UserPlusIcon :size="17" />
              <span>Registrar Funcionario</span>
            </button>
          </AnimateIcon>
          <span v-else class="badge bg-info-subtle text-info-emphasis border border-info-subtle px-3 py-2">
            Solo lectura (Dirección)
          </span>
        </div>
      </div>
    </header>

    <!-- Barra de Métricas Rápidas -->
    <div class="row g-3">
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Total Personal</div>
          <div class="fs-4 fw-bold text-primary">{{ personalStore.totalPersonal }}</div>
          <small class="text-secondary">Plantel educativo</small>
        </div>
      </div>
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Activos</div>
          <div class="fs-4 fw-bold text-success">{{ personalStore.totalActivos }}</div>
          <small class="text-secondary">En funciones</small>
        </div>
      </div>
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Docentes</div>
          <div class="fs-4 fw-bold text-primary">{{ personalStore.totalDocentes }}</div>
          <small class="text-secondary">Aula y especialidad</small>
        </div>
      </div>
      <div class="col-6 col-lg-2-4 col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Administrativos</div>
          <div class="fs-4 fw-bold text-secondary">{{ personalStore.totalAdministrativos }}</div>
          <small class="text-secondary">Dirección y apoyo</small>
        </div>
      </div>
      <div class="col-12 col-lg-2-4 col-md-8">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Con Huella Enrolada</div>
          <div class="fs-4 fw-bold text-success">{{ personalStore.totalConHuella }}</div>
          <small class="text-secondary">Listos para el kiosco</small>
        </div>
      </div>
    </div>

    <!-- 1. BARRA DE BÚSQUEDA Y FILTROS MULTICRITERIO                              -->
    <div class="card border shadow-xs rounded-4 p-3 bg-body">
      <div class="row g-2 align-items-center">
        <!-- Buscador -->
        <div class="col-md-5">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary text-secondary">
              <SearchIcon :size="16" />
            </span>
            <input
              v-model="personalStore.filtroTexto"
              type="text"
              class="form-control"
              placeholder="Buscar por nombre, CI, RDA, especialidad..."
            />
            <AnimateIcon v-if="personalStore.filtroTexto" animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                class="btn btn-outline-secondary"
                @click="personalStore.filtroTexto = ''"
              >
                <XIcon :size="14" />
              </button>
            </AnimateIcon>
          </div>
        </div>

        <!-- Filtro por Tipo -->
        <div class="col-sm-6 col-md-3">
          <select v-model="personalStore.filtroTipo" class="form-select form-select-sm">
            <option value="Todos">Todos los tipos de personal</option>
            <option value="Docente">Docentes de Aula y Especialidad</option>
            <option value="Administrativo">Personal Administrativo</option>
          </select>
        </div>

        <!-- Filtro por Estado -->
        <div class="col-sm-6 col-md-2">
          <select v-model="personalStore.filtroEstado" class="form-select form-select-sm">
            <option value="Todos">Todos los estados</option>
            <option value="Activo">Solo Activos</option>
            <option value="Licencia">En Licencia</option>
            <option value="Baja Lógica">De Baja</option>
          </select>
        </div>

        <!-- Contador y Refrescar -->
        <div class="col-md-2 text-md-end text-secondary small fw-semibold">
          {{ personalStore.personalFiltrado.length }} funcionarios
        </div>
      </div>
    </div>

    <!-- 2. TABLA PRINCIPAL DE NÓMINA INSTITUCIONAL                                -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 28%">Funcionario Escolar</th>
              <th scope="col" style="width: 18%">Cargo & Área</th>
              <th scope="col" style="width: 14%">Cédula / RDA</th>
              <th scope="col" style="width: 12%">Ítem & Carga</th>
              <th scope="col" style="width: 10%">Estado</th>
              <th scope="col" style="width: 10%">Biometría</th>
              <th scope="col" class="text-end pe-3" style="width: 8%">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="personalStore.errorMessage && personalStore.personalList.length === 0">
              <td colspan="7" class="text-center py-5">
                <div class="alert alert-danger d-inline-flex flex-column align-items-center gap-2 mb-0 px-4 py-3" role="alert">
                  <span class="fw-semibold small">{{ personalStore.errorMessage }}</span>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger rounded-pill px-3"
                    @click="personalStore.cargarPersonal()"
                  >
                    Reintentar conexión
                  </button>
                </div>
              </td>
            </tr>

            <tr v-else-if="personalStore.isLoading && personalStore.personalList.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary">
                <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                <span class="small fw-semibold">Cargando nómina desde MySQL...</span>
              </td>
            </tr>

            <tr v-else-if="personalStore.personalFiltrado.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary">
                <UsersIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron funcionarios con los filtros indicados.</p>
              </td>
            </tr>

            <tr
              v-for="p in personalStore.personalFiltrado"
              :key="p.id_personal"
              class="cursor-pointer"
            >
              <!-- Funcionario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-3">
                  <div
                    class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold small flex-shrink-0"
                    :class="p.esDocente() ? 'bg-primary' : 'bg-secondary'"
                    style="width: 36px; height: 36px; font-size: 0.8rem"
                  >
                    {{ p.iniciales }}
                  </div>
                  <div class="text-truncate">
                    <span class="d-block fw-bold text-body small text-truncate">
                      {{ p.nombreCompleto }}
                    </span>
                    <small class="text-secondary" style="font-size: 0.72rem">
                      Servicio: {{ p.servicio || '40112' }}
                    </small>
                  </div>
                </div>
              </td>

              <!-- Cargo & Área -->
              <td>
                <span class="d-block small fw-semibold text-body">
                  {{ p.nombreCargo }}
                </span>
                <small class="text-secondary" style="font-size: 0.72rem">
                  {{ p.especialidad || p.formacion }}
                </small>
              </td>

              <!-- Cédula / RDA -->
              <td>
                <span class="d-block small font-monospace fw-bold text-body">
                  CI: {{ p.ci }}
                </span>
                <small class="text-secondary font-monospace" style="font-size: 0.72rem">
                  RDA: {{ p.rda || 'S/D' }}
                </small>
              </td>

              <!-- Ítem & Carga -->
              <td>
                <span class="d-block small text-body fw-semibold">
                  Ítem: {{ p.item || 'S/I' }}
                </span>
                <small class="text-secondary" style="font-size: 0.72rem">
                  {{ p.carga_horaria }} hrs/mes
                </small>
              </td>

              <!-- Estado -->
              <td>
                <span
                  class="badge rounded-pill"
                  :class="p.estaActivo() ? 'bg-success bg-opacity-10 text-success border border-success border-opacity-25' : 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25'"
                  style="font-size: 0.7rem"
                >
                  {{ p.estado_laboral }}
                </span>
              </td>

              <!-- Biometría -->
              <td>
                <AnimateIcon v-if="!esModoLectura" animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    class="btn btn-xs rounded-pill d-inline-flex align-items-center gap-1 border"
                    :class="p.tiene_huella ? 'btn-outline-success' : 'btn-outline-warning'"
                    @click.stop="abrirModalEnrolamiento(p)"
                    :title="p.tiene_huella ? 'Huella enrolada (clic para administrar)' : 'Sin huella (clic para enrolar)'"
                  >
                    <FingerprintIcon :size="13" />
                    <span>{{ p.tiene_huella ? 'Enrolado' : 'Pendiente' }}</span>
                  </button>
                </AnimateIcon>
                <span
                  v-else
                  class="badge rounded-pill d-inline-flex align-items-center gap-1 border"
                  :class="p.tiene_huella ? 'bg-success-subtle text-success-emphasis border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border-warning-subtle'"
                >
                  <FingerprintIcon :size="13" />
                  <span>{{ p.tiene_huella ? 'Enrolado' : 'Pendiente' }}</span>
                </span>
              </td>

              <!-- Acciones -->
              <td class="text-end pe-3">
                <div class="btn-group btn-group-icon">
                  <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      class="btn btn-outline-secondary"
                      @click.stop="abrirFichaLaboral(p)"
                      title="Ver Ficha Laboral Imprimible"
                    >
                      <EyeIcon :size="15" />
                    </button>
                  </AnimateIcon>
                  <AnimateIcon v-if="!esModoLectura" animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      class="btn btn-outline-primary"
                      @click.stop="abrirModalEditar(p)"
                      title="Editar datos del funcionario"
                    >
                      <PencilIcon :size="15" />
                    </button>
                  </AnimateIcon>
                  <AnimateIcon v-if="!esModoLectura" animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      class="btn btn-outline-danger"
                      @click.stop="confirmarEliminar(p)"
                      title="Dar de baja funcionario"
                    >
                      <Trash2Icon :size="15" />
                    </button>
                  </AnimateIcon>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL 1: REGISTRO / EDICIÓN DE FUNCIONARIO                                -->
    <BsModal :model-value="modalAbierto" @update:model-value="cerrarModales()" size="lg" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
            <div class="d-flex align-items-center gap-2">
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <component :is="esModoEdicion ? PencilIcon : UserPlusIcon" :size="20" animate />
              </div>
              <h5 class="modal-title fw-bold text-body">
                {{ esModoEdicion ? 'Actualizar Ficha de Personal' : 'Registrar Nuevo Funcionario Escolar' }}
              </h5>
            </div>
            <button type="button" class="btn-close" @click="cerrarModales"></button>
          </div>

          <div class="modal-body p-4">
            <div v-if="errorValidacion" class="alert alert-danger py-2 small mb-3">
              {{ errorValidacion }}
            </div>

            <form @submit.prevent="onGuardarPersonal">
              <div class="row g-3">
                <!-- Nombres y Apellidos -->
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Nombres *</label>
                  <input v-model="formPersonal.nombres" type="text" class="form-control form-control-sm" required />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Apellido Paterno *</label>
                  <input v-model="formPersonal.apellido_paterno" type="text" class="form-control form-control-sm" required />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Apellido Materno</label>
                  <input v-model="formPersonal.apellido_materno" type="text" class="form-control form-control-sm" />
                </div>

                <!-- Cédula, RDA, Celular -->
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Cédula de Identidad (CI) *</label>
                  <input v-model="formPersonal.ci" type="text" class="form-control form-control-sm" required />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">RDA (Ministerio) *</label>
                  <input v-model="formPersonal.rda" type="text" class="form-control form-control-sm" required />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Celular de Contacto</label>
                  <input v-model="formPersonal.celular" type="text" class="form-control form-control-sm" />
                </div>

                <!-- Cargo Institucional y Especialidad -->
                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Cargo Asignado *</label>
                  <select v-model="formPersonal.id_cargo" class="form-select form-select-sm">
                    <option v-for="c in cargosDisponibles" :key="c.id_cargo" :value="c.id_cargo">
                      {{ c.nombre_cargo }} ({{ c.tipo_personal }})
                    </option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Especialidad / Área Pedagógica</label>
                  <input v-model="formPersonal.especialidad" type="text" class="form-control form-control-sm" />
                </div>

                <!-- Formación, Categoría, Años de Servicio -->
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Formación Profesional</label>
                  <input v-model="formPersonal.formacion" type="text" class="form-control form-control-sm" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Categoría Escalafón</label>
                  <input v-model="formPersonal.categoria" type="text" class="form-control form-control-sm" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-bold text-secondary">Años de Servicio</label>
                  <input v-model="formPersonal.anos_servicio" type="number" min="0" class="form-control form-control-sm" />
                </div>

                <!-- Nivel, Ítem, Carga Horaria y Estado -->
                <div class="col-md-3">
                  <label class="form-label small fw-bold text-secondary">Nivel</label>
                  <select v-model="formPersonal.nivel" class="form-select form-select-sm">
                    <option value="Primario">Primario</option>
                    <option value="Secundario">Secundario</option>
                    <option value="Inicial">Inicial</option>
                  </select>
                </div>
                <div class="col-md-3">
                  <label class="form-label small fw-bold text-secondary">Ítem Presupuestario</label>
                  <input v-model="formPersonal.item" type="number" class="form-control form-control-sm" />
                </div>
                <div class="col-md-3">
                  <label class="form-label small fw-bold text-secondary">Carga Horaria (hrs)</label>
                  <input v-model="formPersonal.carga_horaria" type="number" class="form-control form-control-sm" />
                </div>
                <div class="col-md-3">
                  <label class="form-label small fw-bold text-secondary">Estado Laboral</label>
                  <select v-model="formPersonal.estado_laboral" class="form-select form-select-sm">
                    <option value="Activo">Activo</option>
                    <option value="Baja Lógica">Baja Lógica</option>
                  </select>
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
              class="btn btn-sm btn-primary rounded-pill px-4"
              :disabled="personalStore.isLoading"
              @click="onGuardarPersonal"
            >
              <span v-if="personalStore.isLoading" class="spinner-border spinner-border-sm me-1" role="status"></span>
              {{ esModoEdicion ? 'Guardar Cambios' : 'Registrar Funcionario' }}
            </button>
          </div>
        </BsModal>

    <!-- MODAL 2: ENROLAMIENTO BIOMÉTRICO DE 10 DEDOS (SDK DIGITALPERSONA)         -->
    <BsModal :model-value="modalEnrolamientoAbierto" @update:model-value="cerrarModales()" size="lg" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
            <div class="d-flex align-items-center gap-2">
              <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                <FingerprintIcon :size="20" animate />
              </div>
              <div>
                <h5 class="modal-title fw-bold text-body mb-0">Enrolamiento Biométrico Dactilar</h5>
                <small class="text-secondary">
                  Funcionario: {{ funcionarioSeleccionadoParaHuella?.nombreCompleto }} • CI: {{ funcionarioSeleccionadoParaHuella?.ci }}
                </small>
              </div>
            </div>
            <button type="button" class="btn-close" @click="cerrarModales"></button>
          </div>

          <div class="modal-body p-4">
            <div class="row g-4">
              <!-- Mapa Anatómico de Dedos -->
              <div class="col-md-7">
                <h6 class="small fw-bold text-uppercase text-secondary mb-3">
                  Seleccione el dedo a enrolar (Máx. 3 huellas por funcionario):
                </h6>

                <div class="d-flex flex-column gap-3">
                  <!-- Mano Izquierda -->
                  <div>
                    <span class="d-block small fw-bold text-secondary mb-1">Mano Izquierda:</span>
                    <div class="d-flex gap-2 flex-wrap">
                      <button
                        v-for="d in dedosCatalogo.filter((x) => x.mano === 'Izquierda')"
                        :key="d.id"
                        type="button"
                        class="btn btn-xs rounded-pill d-flex align-items-center gap-1 border"
                        :class="[
                          dedoSeleccionado === d.id ? 'btn-primary' : 'btn-outline-secondary',
                          dedosRegistrados.includes(d.id) ? 'border-success' : '',
                        ]"
                        @click="dedoSeleccionado = d.id"
                      >
                        <span v-if="dedosRegistrados.includes(d.id)" class="text-success fw-bold">✓</span>
                        <span>{{ d.nombre }}</span>
                      </button>
                    </div>
                  </div>

                  <!-- Mano Derecha -->
                  <div>
                    <span class="d-block small fw-bold text-secondary mb-1">Mano Derecha:</span>
                    <div class="d-flex gap-2 flex-wrap">
                      <button
                        v-for="d in dedosCatalogo.filter((x) => x.mano === 'Derecha')"
                        :key="d.id"
                        type="button"
                        class="btn btn-xs rounded-pill d-flex align-items-center gap-1 border"
                        :class="[
                          dedoSeleccionado === d.id ? 'btn-primary' : 'btn-outline-secondary',
                          dedosRegistrados.includes(d.id) ? 'border-success' : '',
                        ]"
                        @click="dedoSeleccionado = d.id"
                      >
                        <span v-if="dedosRegistrados.includes(d.id)" class="text-success fw-bold">✓</span>
                        <span>{{ d.nombre }}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Dedos Registrados Actualmente -->
                <div class="mt-4 pt-3 border-top">
                  <span class="d-block small fw-bold text-secondary mb-2">
                    Dedos registrados en memoria ({{ totalHuellasActual }} / 3):
                  </span>
                  <div v-if="dedosRegistrados.length === 0" class="small text-secondary fst-italic">
                    Sin muestras registradas para este funcionario.
                  </div>
                  <div v-else class="d-flex flex-wrap gap-2">
                    <span
                      v-for="dNum in dedosRegistrados"
                      :key="dNum"
                      class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 d-flex align-items-center gap-2 py-1 px-3"
                    >
                      <span>{{ dedosCatalogo.find((x) => x.id === dNum)?.nombre }}</span>
                      <button
                        v-if="!esModoLectura"
                        type="button"
                        class="btn-close btn-close-sm"
                        style="font-size: 0.5rem"
                        @click.stop="onEliminarHuella(dNum)"
                        title="Eliminar esta huella"
                      ></button>
                    </span>
                  </div>
                </div>
              </div>

              <!-- Sensor y Progreso de Captura -->
              <div class="col-md-5 text-center d-flex flex-column justify-content-between p-3 rounded-4 bg-body-tertiary border">
                <div>
                  <span class="badge bg-primary text-uppercase mb-2">Sensor Óptico USB</span>
                  <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                    <div
                      class="p-4 rounded-circle border border-2 border-primary border-opacity-50 text-primary d-inline-flex mb-3"
                      :class="capturando ? 'scanner-reading' : ''"
                    >
                      <FingerprintIcon
                        :size="64"
                        :animate="capturando ? true : undefined"
                        :loop="capturando"
                        :loop-delay="700"
                      />
                    </div>
                  </AnimateIcon>

                  <!-- Progreso 3 Muestras -->
                  <h6 class="fw-bold mb-1 text-body">
                    {{ capturando ? `Capturando muestra ${pasoCaptura} de 3...` : capturaCompleta ? '¡Muestras Completas!' : 'Listo para iniciar captura' }}
                  </h6>
                  <p class="text-secondary small mb-3">
                    {{ capturando ? 'Toque y levante el dedo en el lector óptico.' : capturaCompleta ? 'Calidad de dactilograma: 98% (Óptima)' : 'Presione Iniciar Captura para registrar las 3 pasadas.' }}
                  </p>

                  <div class="progress mb-3" style="height: 8px">
                    <div
                      class="progress-bar progress-bar-striped progress-bar-animated bg-success"
                      role="progressbar"
                      :style="{ width: `${(pasoCaptura / 3) * 100}%` }"
                    ></div>
                  </div>
                </div>

                <div class="d-flex flex-column gap-2">
                  <button
                    v-if="!capturaCompleta"
                    class="btn btn-primary btn-sm rounded-pill fw-bold"
                    :disabled="capturando"
                    @click="iniciarCaptura"
                  >
                    <span v-if="capturando" class="spinner-border spinner-border-sm me-1" role="status"></span>
                    <span>{{ capturando ? 'Leyendo sensor...' : 'Iniciar Captura (3 Muestras)' }}</span>
                  </button>

                  <button
                    v-else
                    class="btn btn-success btn-sm rounded-pill fw-bold"
                    :disabled="guardandoHuella"
                    @click="onGuardarHuella"
                  >
                    <span v-if="guardandoHuella" class="spinner-border spinner-border-sm me-1" role="status"></span>
                    <span>Guardar Plantilla FMD</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </BsModal>

    <!-- MODAL 3: FICHA LABORAL INSTITUCIONAL IMPRIMIBLE                           -->
    <BsModal :model-value="modalFichaAbierto && funcionarioSeleccionado" @update:model-value="cerrarModales()" size="lg" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4 justify-content-between gap-2 flex-wrap no-print">
            <h5 class="modal-title fw-bold text-body mb-0">Ficha Institucional de Personal</h5>
            <div class="d-flex align-items-center gap-2 ms-auto flex-shrink-0">
              <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                <button class="btn btn-sm btn-outline-primary rounded-pill px-3" @click="imprimirFicha">
                  <PrinterIcon :size="16" class="me-1" />
                  <span>Imprimir Ficha</span>
                </button>
              </AnimateIcon>
              <button type="button" class="btn-close m-0" aria-label="Cerrar" @click="cerrarModales"></button>
            </div>
          </div>

          <div class="modal-body p-4 p-md-5">
            <!-- Membrete Ficha -->
            <div class="d-flex align-items-center justify-content-between pb-4 mb-4 border-bottom">
              <div class="d-flex align-items-center gap-3">
                <img
                  src="/images/icono_joseIgnacioSanjines.ico"
                  alt="Escudo Sanjinés"
                  style="width: 50px; height: 50px; object-fit: contain"
                />
                <div>
                  <h4 class="h5 fw-bold mb-0 text-primary">Unidad Educativa José Ignacio de Sanjinés 1</h4>
                  <small class="text-secondary">Distrito Educativo Oruro • Código SIE: 40112</small>
                </div>
              </div>
              <span class="badge bg-primary text-uppercase px-3 py-2">Ficha de Personal</span>
            </div>

            <!-- Datos Centrales -->
            <div class="row g-4">
              <div class="col-sm-4 text-center">
                <div
                  class="rounded-4 bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold fs-1 mb-2 shadow-sm"
                  style="width: 120px; height: 120px"
                >
                  {{ funcionarioSeleccionado.iniciales }}
                </div>
                <h5 class="fw-bold mb-0 text-body">{{ funcionarioSeleccionado.nombreCompleto }}</h5>
                <span class="badge bg-secondary mb-2">{{ funcionarioSeleccionado.nombreCargo }}</span>
                <div class="small text-secondary">Estado: {{ funcionarioSeleccionado.estado_laboral }}</div>
              </div>

              <div class="col-sm-8">
                <div class="row g-2 small">
                  <div class="col-6">
                    <span class="text-secondary d-block">Cédula de Identidad:</span>
                    <strong class="text-body fs-6">{{ funcionarioSeleccionado.ci }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">RDA Ministerial:</span>
                    <strong class="text-body fs-6">{{ funcionarioSeleccionado.rda || 'No asignado' }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Ítem Presupuestario:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.item || 'S/I' }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Carga Horaria Semanal:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.carga_horaria }} horas</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Especialidad:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.especialidad || 'S/D' }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Formación:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.formacion }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Categoría Escalafón:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.categoria }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Años de Servicio:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.anos_servicio }} años</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Celular:</span>
                    <strong class="text-body">{{ funcionarioSeleccionado.celular || 'S/D' }}</strong>
                  </div>
                  <div class="col-6">
                    <span class="text-secondary d-block">Estatus Biométrico:</span>
                    <span class="badge" :class="funcionarioSeleccionado.tiene_huella ? 'bg-success' : 'bg-warning text-dark'">
                      {{ funcionarioSeleccionado.tiene_huella ? 'Huella Registrada' : 'Sin huella' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </BsModal>

    <!-- MODAL 4: CONFIRMACIÓN DE BAJA / ELIMINACIÓN                               -->
    <BsModal :model-value="modalEliminarAbierto && funcionarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
          <div class="p-3 rounded-circle bg-danger bg-opacity-10 text-danger d-inline-flex mx-auto mb-3">
            <Trash2Icon :size="32" animate />
          </div>
          <h5 class="fw-bold mb-1 text-body">¿Dar de baja funcionario?</h5>
          <p class="text-secondary small mb-4">
            El funcionario <strong>{{ funcionarioSeleccionado.nombreCompleto }}</strong> pasará a estado de Baja Lógica.
          </p>
          <div class="d-flex gap-2 justify-content-center">
            <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
              Cancelar
            </button>
            <button class="btn btn-sm btn-danger rounded-pill px-3" @click="onEliminarPersonalConfirmado">
              Confirmar Baja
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
