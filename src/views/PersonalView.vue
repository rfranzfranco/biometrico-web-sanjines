<script setup>
import BsModal from '../components/BsModal.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import { useToast } from '../composables/useToast'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { usePersonalStore } from '../stores/personalStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  EyeIcon,
  FingerprintIcon,
  PencilIcon,
  PrinterIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  TriangleAlertIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from '../components/animate-ui/icons'

const CODIGO_SIE_INSTITUCIONAL = '81230110'
const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

const personalStore = usePersonalStore()
const authStore = useAuthStore()
const esModoLectura = computed(() => authStore.isDirectora)

const {
  currentPage: paginaPersonal,
  pageSize: tamanoPaginaPersonal,
  pageSizeOptions: opcionesTamanoPersonal,
  totalItems: totalPersonalPaginado,
  totalPages: totalPaginasPersonal,
  paginatedItems: personalPaginado,
} = usePagination(() => personalStore.personalFiltrado, {
  initialPageSize: 10,
  resetDeps: [
    () => personalStore.filtroTexto,
    () => personalStore.filtroTipo,
    () => personalStore.filtroEstado,
  ],
})

const cargosDisponibles = computed(() => personalStore.cargos)
const cargosDocentes = computed(() => cargosDisponibles.value.filter((c) => c.esDocente()))
const cargosAdministrativos = computed(() =>
  cargosDisponibles.value.filter((c) => c.esAdministrativo()),
)
const serviciosDisponibles = computed(() => personalStore.servicios)

// Catálogos institucionales cerrados (etiquetas legibles manteniendo abreviaturas oficiales en BDD)
const FORMACIONES_CATALOGO = [
  'Maestro Normalista',
  'Licenciatura',
  'Técnico Superior',
  'Técnico Medio',
  'Bachiller',
]

const CATEGORIAS_CATALOGO = [
  { value: '0', label: 'Categoría 0 (Cero)' },
  { value: '5ta', label: '5ta Categoría' },
  { value: '4ta', label: '4ta Categoría' },
  { value: '3ra', label: '3ra Categoría' },
  { value: '2da', label: '2da Categoría' },
  { value: '1ra', label: '1ra Categoría' },
  { value: 'M', label: 'Mérito (M)' },
  { value: 's/c', label: 'Sin Categoría (s/c)' },
]

const ESPECIALIDADES_CATALOGO = [
  { value: 'ED.BASICA', label: 'Educación Básica (ED.BASICA)' },
  { value: 'ED. INICIAL FAM COM', label: 'Educación Inicial Familiar Comunitaria (ED. INICIAL FAM COM)' },
  { value: 'PROF. EFD P-S', label: 'Educación Física y Deportes (PROF. EFD P-S)' },
  { value: 'PROF. EMU P-S', label: 'Educación Musical (PROF. EMU P-S)' },
  { value: 'PROF TEC TECNG', label: 'Técnica Tecnológica (PROF TEC TECNG)' },
  { value: 'PROF. REL P-S', label: 'Valores, Espiritualidad y Religiones (PROF. REL P-S)' },
  { value: 'VER PRIM', label: 'Valores y Religiones Primaria (VER PRIM)' },
  { value: 'LICENCIADA', label: 'Licenciatura en Educación (LICENCIADA)' },
  { value: 'C.JURIDICAS', label: 'Ciencias Jurídicas (C.JURIDICAS)' },
  { value: 'OPERADOR DE COMP.', label: 'Operador de Computadoras (OPERADOR DE COMP.)' },
  { value: 'Bachiller', label: 'Bachiller' },
]

const ASIGNATURAS_GRADOS_GRUPOS = [
  {
    label: 'Educación Primaria (MAEP)',
    opciones: [
      'MAEP 1° "A"',
      'MAEP 1° "B"',
      'MAEP 1° "C"',
      'MAEP 2° "A"',
      'MAEP 2° "B"',
      'MAEP 2° "C"',
      'MAEP 3° "A"',
      'MAEP 3° "B"',
      'MAEP 3° "C"',
      'MAEP 4° "A"',
      'MAEP 4° "B"',
      'MAEP 4° "C"',
      'MAEP 5° "A"',
      'MAEP 5° "B"',
      'MAEP 5° "C"',
      'MAEP 6° "A"',
      'MAEP 6° "B"',
      'MAEP 6° "C"',
    ],
  },
  {
    label: 'Educación Inicial (MAEI)',
    opciones: ['MAEI 1 SECC A', 'MAEI 1 SECC B', 'MAEI 2 SECC A', 'MAEI 2 SECC B'],
  },
  {
    label: 'Áreas de Especialidad',
    opciones: [
      'EFD 1 ABC',
      'EFD (2-4) ABC',
      'EDF (3-5-6) ABC',
      'EM (1-2-3) ABC',
      'EM (3-4-5-6) 3B,5AB,ABC',
      'TT 1A,B,C-2A,B,C,3A,B,C,4AB,5B',
      'TT (4-5-6) A-,A-C-A,B,C',
      'RVE (1-3-6) ABC',
      'RVE (2-4-5-6) 4A,BC,6B,ABC',
    ],
  },
  {
    label: 'Funciones Administrativas',
    opciones: [
      'Directora institucionalizada',
      'Adm. - Secretario',
      'Asis. Administrativo',
      'Portero',
    ],
  },
]

const TODAS_ASIGNATURAS_CATALOGO = ASIGNATURAS_GRADOS_GRUPOS.flatMap((g) => g.opciones)

const CARGAS_HORARIAS_ESTANDAR = [24, 48, 64, 72, 80, 88, 96]

const modalAbierto = ref(false)
const modalFichaAbierto = ref(false)
const modalEliminarAbierto = ref(false)
const modalReactivarAbierto = ref(false)
const modalEnrolamientoAbierto = ref(false)
const esModoEdicion = ref(false)
const funcionarioSeleccionado = ref(null)
const funcionarioSeleccionadoParaHuella = ref(null)

// Estado del Enrolamiento Biométrico (DigitalPersona U.are.U 4500)
const dedoSeleccionado = ref(3) // 3 = Índice Derecho según convención 0..9 en t_huella_biometrica
const dedoPendienteEliminar = ref(null)
const eliminandoHuella = ref(false)
const dedosRegistrados = computed(() => personalStore.dedosRegistrados)
const totalHuellasActual = computed(() => personalStore.totalHuellas)
const capturando = computed(() => personalStore.capturando)
const pasoCaptura = computed(() => personalStore.pasoCaptura)
const totalMuestrasRequeridas = computed(() => personalStore.totalMuestrasRequeridas || 4)
const capturaCompleta = computed(() => personalStore.capturaCompleta)
const guardandoHuella = computed(() => personalStore.guardandoHuella)
const bridgeConectado = computed(() => personalStore.bridgeConectado)
const lectorConectado = computed(() => personalStore.lectorConectado)
const lectorInfo = computed(() => personalStore.lectorInfo)
const previewHuellaBase64 = computed(() => personalStore.previewHuellaBase64)
const mensajeSensor = computed(() => personalStore.mensajeSensor)
const errorSensor = computed(() => personalStore.errorSensor)
const estadoTactil = computed(() => personalStore.estadoTactil)
const calidadCaptura = computed(() => personalStore.calidadCaptura)

const { mostrarToast } = useToast()

// Formulario reactivo para Crear / Editar alineado 1:1 con t_personal
const formPersonal = ref({
  id_personal: null,
  nombres: '',
  apellido_paterno: '',
  apellido_materno: '',
  ci: '',
  celular: '',
  id_cargo: 2,
  servicio: '40112',
  nivel: 'Primario',
  especialidad: 'ED.BASICA',
  rda: '',
  formacion: 'Maestro Normalista',
  categoria: '0',
  anos_servicio: 0,
  asignatura_grado: '',
  item: null,
  carga_horaria: 88,
  estado_laboral: 'Activo',
})

// Selectores auxiliares para permitir catálogo cerrado + opción libre controlada
const especialidadSelect = ref('ED.BASICA')
const especialidadOtra = ref('')
const asignaturaSelect = ref('')
const asignaturaOtra = ref('')
const asignaturaValorActualBd = ref('')
const cargaHorariaSelect = ref('88')
const cargaHorariaOtra = ref(null)
const errorValidacion = ref('')

const cargoSeleccionadoObj = computed(() =>
  cargosDisponibles.value.find((c) => Number(c.id_cargo) === Number(formPersonal.value.id_cargo)),
)

const esCargoAdministrativo = computed(() => cargoSeleccionadoObj.value?.esAdministrativo() || false)

const formacionesDisponibles = computed(() => {
  const actual = String(formPersonal.value.formacion || '').trim()
  if (actual && !FORMACIONES_CATALOGO.includes(actual)) {
    return [actual, ...FORMACIONES_CATALOGO]
  }
  return FORMACIONES_CATALOGO
})

const categoriasDisponibles = computed(() => {
  const actual = String(formPersonal.value.categoria || '').trim()
  if (actual && !CATEGORIAS_CATALOGO.some((c) => c.value === actual)) {
    return [{ value: actual, label: actual }, ...CATEGORIAS_CATALOGO]
  }
  return CATEGORIAS_CATALOGO
})

const itemDuplicadoAviso = computed(() => {
  const raw = formPersonal.value.item
  if (raw === null || raw === undefined || raw === '') return ''
  const itemNum = Number(raw)
  if (!Number.isInteger(itemNum) || itemNum <= 0) return ''
  const otro = personalStore.personalList.find(
    (p) =>
      p.item !== null &&
      Number(p.item) === itemNum &&
      Number(p.id_personal) !== Number(formPersonal.value.id_personal || 0),
  )
  return otro ? `El ítem ${itemNum} ya pertenece a ${otro.nombreCompleto}.` : ''
})

// Sincronizar nivel educativo 3FN al cambiar el código de servicio
watch(
  () => formPersonal.value.servicio,
  (nuevoCodigo) => {
    const srv = serviciosDisponibles.value.find((s) => s.codigo_servicio === String(nuevoCodigo))
    if (srv) {
      formPersonal.value.nivel = srv.nivel
    }
  },
)

// Sincronizar carga_horaria automáticamente al cambiar tipo de cargo (Docente vs Administrativo)
watch(esCargoAdministrativo, (esAdmin) => {
  if (esAdmin) {
    formPersonal.value.carga_horaria = null
    cargaHorariaSelect.value = ''
    cargaHorariaOtra.value = null
  } else if (formPersonal.value.carga_horaria === null || formPersonal.value.carga_horaria === '') {
    formPersonal.value.carga_horaria = 88
    cargaHorariaSelect.value = '88'
  }
})

watch(especialidadSelect, (val) => {
  if (val !== '__OTRA__') {
    formPersonal.value.especialidad = val
    especialidadOtra.value = ''
  }
})

watch(especialidadOtra, (val) => {
  if (especialidadSelect.value === '__OTRA__') {
    formPersonal.value.especialidad = val
  }
})

watch(asignaturaSelect, (val) => {
  if (val !== '__OTRA__') {
    formPersonal.value.asignatura_grado = val
    asignaturaOtra.value = ''
  }
})

watch(asignaturaOtra, (val) => {
  if (asignaturaSelect.value === '__OTRA__') {
    formPersonal.value.asignatura_grado = val
  }
})

watch(cargaHorariaSelect, (val) => {
  if (esCargoAdministrativo.value) {
    formPersonal.value.carga_horaria = null
    return
  }
  if (val === '') {
    formPersonal.value.carga_horaria = null
    cargaHorariaOtra.value = null
  } else if (val === '__OTRA__') {
    formPersonal.value.carga_horaria =
      cargaHorariaOtra.value !== null && cargaHorariaOtra.value !== ''
        ? Number(cargaHorariaOtra.value)
        : null
  } else {
    formPersonal.value.carga_horaria = Number(val)
    cargaHorariaOtra.value = null
  }
})

watch(cargaHorariaOtra, (val) => {
  if (cargaHorariaSelect.value === '__OTRA__' && !esCargoAdministrativo.value) {
    formPersonal.value.carga_horaria = val !== null && val !== '' ? Number(val) : null
  }
})

function volverAListaEspecialidad() {
  especialidadSelect.value = ''
  especialidadOtra.value = ''
  formPersonal.value.especialidad = ''
}

function volverAListaAsignatura() {
  asignaturaSelect.value = asignaturaValorActualBd.value || ''
  asignaturaOtra.value = ''
  formPersonal.value.asignatura_grado = asignaturaSelect.value
}

function volverAListaCargaHoraria() {
  cargaHorariaSelect.value = '88'
  cargaHorariaOtra.value = null
  formPersonal.value.carga_horaria = 88
}

function obtenerEtiquetaEspecialidad(codigo) {
  const norm = String(codigo || '').trim()
  if (!norm) return 'S/D'
  const match = ESPECIALIDADES_CATALOGO.find((e) => e.value.toLowerCase() === norm.toLowerCase())
  return match ? match.label : norm
}

function claseBadgeEstado(persona) {
  if (persona.estaActivo()) {
    return 'bg-success bg-opacity-10 text-success border border-success border-opacity-25'
  }
  if (persona.estaEnLicencia()) {
    return 'bg-warning bg-opacity-10 text-warning-emphasis border border-warning border-opacity-25'
  }
  return 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25'
}

function esPropiaFicha(persona) {
  return Number(authStore.currentUser?.id_personal) === Number(persona?.id_personal)
}

onMounted(async () => {
  await Promise.all([
    personalStore.cargarPersonal(),
    personalStore.cargarCargos(),
    personalStore.cargarServicios(),
  ])
  if (personalStore.personalList.length > 0) {
    funcionarioSeleccionadoParaHuella.value = personalStore.personalList[0]
  }
})

onUnmounted(() => {
  personalStore.desconectarLectorBiometrico()
})

function imprimirFicha() {
  window.print()
}

async function cerrarModales() {
  if (modalEnrolamientoAbierto.value && personalStore.capturando) {
    await personalStore.detenerCaptura()
  } else {
    personalStore.reiniciarCaptura()
  }
  modalAbierto.value = false
  modalFichaAbierto.value = false
  modalEliminarAbierto.value = false
  modalReactivarAbierto.value = false
  modalEnrolamientoAbierto.value = false
  funcionarioSeleccionado.value = null
  dedoPendienteEliminar.value = null
  eliminandoHuella.value = false
  errorValidacion.value = ''
}

function sincronizarAuxiliaresFormulario(especialidadVal, asignaturaVal, cargaVal, esAdmin) {
  const espNorm = String(especialidadVal || '').trim()
  const matchEsp = ESPECIALIDADES_CATALOGO.find(
    (e) => e.value.toLowerCase() === espNorm.toLowerCase(),
  )
  if (!espNorm) {
    especialidadSelect.value = ''
    especialidadOtra.value = ''
  } else if (matchEsp) {
    especialidadSelect.value = matchEsp.value
    especialidadOtra.value = ''
  } else {
    especialidadSelect.value = '__OTRA__'
    especialidadOtra.value = espNorm
  }

  const asigNorm = String(asignaturaVal || '').trim()
  if (!asigNorm) {
    asignaturaValorActualBd.value = ''
    asignaturaSelect.value = ''
    asignaturaOtra.value = ''
  } else if (TODAS_ASIGNATURAS_CATALOGO.includes(asigNorm)) {
    asignaturaValorActualBd.value = ''
    asignaturaSelect.value = asigNorm
    asignaturaOtra.value = ''
  } else {
    // Conservar limpiamente variantes existentes en BD (ej. "MAEP 4°C") dentro del propio <select>
    asignaturaValorActualBd.value = asigNorm
    asignaturaSelect.value = asigNorm
    asignaturaOtra.value = ''
  }

  if (esAdmin || cargaVal === null || cargaVal === undefined || cargaVal === '') {
    cargaHorariaSelect.value = ''
    cargaHorariaOtra.value = null
  } else if (CARGAS_HORARIAS_ESTANDAR.includes(Number(cargaVal))) {
    cargaHorariaSelect.value = String(Number(cargaVal))
    cargaHorariaOtra.value = null
  } else {
    cargaHorariaSelect.value = '__OTRA__'
    cargaHorariaOtra.value = Number(cargaVal)
  }
}

function abrirModalCrear() {
  if (esModoLectura.value) return
  esModoEdicion.value = false
  errorValidacion.value = ''
  const cargoInicial = cargosDocentes.value[0] || cargosDisponibles.value[0]
  const idCargoInicial = cargoInicial?.id_cargo || 2
  const esAdminInicial = cargoInicial?.esAdministrativo() || false

  formPersonal.value = {
    id_personal: null,
    nombres: '',
    apellido_paterno: '',
    apellido_materno: '',
    ci: '',
    celular: '',
    id_cargo: idCargoInicial,
    servicio: '40112',
    nivel: 'Primario',
    especialidad: 'ED.BASICA',
    rda: '',
    formacion: 'Maestro Normalista',
    categoria: '0',
    anos_servicio: 0,
    asignatura_grado: '',
    item: null,
    carga_horaria: esAdminInicial ? null : 88,
    estado_laboral: 'Activo',
  }
  sincronizarAuxiliaresFormulario(
    formPersonal.value.especialidad,
    formPersonal.value.asignatura_grado,
    formPersonal.value.carga_horaria,
    esAdminInicial,
  )
  modalAbierto.value = true
}

function abrirModalEditar(p) {
  if (esModoLectura.value) return
  esModoEdicion.value = true
  errorValidacion.value = ''
  const esAdmin = p.esAdministrativo()
  formPersonal.value = {
    id_personal: p.id_personal,
    nombres: p.nombres,
    apellido_paterno: p.apellido_paterno,
    apellido_materno: p.apellido_materno || '',
    ci: p.ci,
    celular: p.celular || '',
    id_cargo: p.id_cargo,
    servicio: p.servicio || '40112',
    nivel: p.nivel || 'Primario',
    especialidad: p.especialidad || '',
    rda: p.rda || '',
    formacion: p.formacion || 'Maestro Normalista',
    categoria: p.categoria || '0',
    anos_servicio: Number(p.anos_servicio || 0),
    asignatura_grado: p.asignatura_grado || '',
    item: p.item !== null && p.item !== undefined ? Number(p.item) : null,
    carga_horaria: esAdmin ? null : p.carga_horaria,
    estado_laboral: p.estado_laboral || 'Activo',
  }
  sincronizarAuxiliaresFormulario(
    formPersonal.value.especialidad,
    formPersonal.value.asignatura_grado,
    formPersonal.value.carga_horaria,
    esAdmin,
  )
  modalAbierto.value = true
}

function abrirFichaLaboral(p) {
  funcionarioSeleccionado.value = p
  modalFichaAbierto.value = true
}

function confirmarEliminar(p) {
  if (esModoLectura.value) return
  if (p.esBajaLogica()) {
    mostrarToast('Este funcionario ya se encuentra en estado de Baja Lógica.', 'info')
    return
  }
  if (esPropiaFicha(p)) {
    mostrarToast('No puede dar de baja su propia ficha en sesión activa.', 'error')
    return
  }
  funcionarioSeleccionado.value = p
  modalEliminarAbierto.value = true
}

function confirmarReactivar(p) {
  if (esModoLectura.value) return
  if (!p.esBajaLogica()) return
  funcionarioSeleccionado.value = p
  modalReactivarAbierto.value = true
}

// ENROLAMIENTO BIOMÉTRICO REAL (DIGITALPERSONA U.are.U 4500)
async function abrirModalEnrolamiento(p) {
  if (esModoLectura.value) return
  if (p.esBajaLogica()) {
    mostrarToast('Reactive al funcionario antes de enrolar huellas biométricas.', 'error')
    return
  }
  funcionarioSeleccionadoParaHuella.value = p
  dedoSeleccionado.value = 3 // Índice Derecho (estándar 0..9 del backend y t_huella_biometrica)
  dedoPendienteEliminar.value = null
  eliminandoHuella.value = false
  personalStore.reiniciarCaptura()
  modalEnrolamientoAbierto.value = true
  await Promise.all([
    personalStore.cargarInfoHuellas(p.id_personal),
    personalStore.conectarLectorBiometrico(),
  ])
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

function seleccionarDedo(idDedo) {
  if (capturando.value) return
  dedoSeleccionado.value = idDedo
  if (capturaCompleta.value) {
    personalStore.reiniciarCaptura()
  }
}

async function verificarConexionLector() {
  const res = await personalStore.conectarLectorBiometrico()
  if (res.success && res.lectorConectado) {
    mostrarToast('Lector DigitalPersona U.are.U 4500 detectado y listo.')
  } else if (res.success) {
    mostrarToast('Agente activo, pero el lector USB no está conectado.', 'error')
  } else if (res.error) {
    mostrarToast(res.error, 'error')
  }
}

async function iniciarCaptura() {
  if (esModoLectura.value) return
  dedoPendienteEliminar.value = null
  const res = await personalStore.iniciarCaptura(dedoSeleccionado.value)
  if (res.error) mostrarToast(res.error, 'error')
}

async function detenerCaptura() {
  await personalStore.detenerCaptura()
}

async function onGuardarHuella() {
  if (esModoLectura.value || !funcionarioSeleccionadoParaHuella.value) return
  const res = await personalStore.guardarHuella(
    funcionarioSeleccionadoParaHuella.value.id_personal,
    dedoSeleccionado.value,
  )
  if (res.success) {
    mostrarToast(
      res.renovada
        ? '¡Huella dactilar actualizada exitosamente!'
        : '¡Huella dactilar registrada exitosamente!',
    )
  } else if (res.error) {
    mostrarToast(res.error, 'error')
  }
}

function solicitarEliminarHuella(dedoNum) {
  if (esModoLectura.value || capturando.value || !funcionarioSeleccionadoParaHuella.value) return
  const info = dedosCatalogo.find((x) => x.id === Number(dedoNum))
  dedoPendienteEliminar.value = {
    id: Number(dedoNum),
    nombre: info?.nombre || `Dedo ${dedoNum}`,
  }
}

function cancelarEliminarHuella() {
  dedoPendienteEliminar.value = null
}

async function confirmarEliminarHuella() {
  if (
    esModoLectura.value ||
    !funcionarioSeleccionadoParaHuella.value ||
    !dedoPendienteEliminar.value
  ) {
    return
  }
  eliminandoHuella.value = true
  try {
    const res = await personalStore.eliminarHuella(
      funcionarioSeleccionadoParaHuella.value.id_personal,
      dedoPendienteEliminar.value.id,
    )
    mostrarToast(
      res.success ? 'Huella dactilar eliminada correctamente.' : res.error,
      res.success ? 'success' : 'error',
    )
    if (res.success) {
      dedoPendienteEliminar.value = null
    }
  } finally {
    eliminandoHuella.value = false
  }
}

// GUARDADO, BAJA LÓGICA Y REACTIVACIÓN DE PERSONAL
async function onGuardarPersonal() {
  errorValidacion.value = ''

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
  if (itemDuplicadoAviso.value) {
    errorValidacion.value = itemDuplicadoAviso.value
    return
  }

  const especialidadFinal =
    especialidadSelect.value === '__OTRA__'
      ? especialidadOtra.value.trim()
      : String(formPersonal.value.especialidad || '').trim()

  const asignaturaFinal =
    asignaturaSelect.value === '__OTRA__'
      ? asignaturaOtra.value.trim()
      : String(formPersonal.value.asignatura_grado || '').trim()

  const payload = {
    ...formPersonal.value,
    nombres: formPersonal.value.nombres.trim(),
    apellido_paterno: formPersonal.value.apellido_paterno.trim(),
    apellido_materno: formPersonal.value.apellido_materno.trim(),
    ci: formPersonal.value.ci.trim(),
    rda: formPersonal.value.rda.trim(),
    celular: formPersonal.value.celular.trim(),
    especialidad: especialidadFinal,
    asignatura_grado: asignaturaFinal,
    anos_servicio: Math.max(0, Number(formPersonal.value.anos_servicio || 0)),
    item:
      formPersonal.value.item !== null &&
      formPersonal.value.item !== undefined &&
      formPersonal.value.item !== ''
        ? Number(formPersonal.value.item)
        : null,
    carga_horaria: esCargoAdministrativo.value
      ? null
      : formPersonal.value.carga_horaria !== null &&
          formPersonal.value.carga_horaria !== undefined &&
          formPersonal.value.carga_horaria !== ''
        ? Number(formPersonal.value.carga_horaria)
        : null,
  }

  const res = await personalStore.guardarPersonal(payload)
  if (res.success) {
    mostrarToast(
      esModoEdicion.value
        ? 'Funcionario actualizado correctamente.'
        : 'Nuevo funcionario registrado con éxito.',
    )
    await cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Ocurrió un error al guardar.'
  }
}

async function onEliminarPersonalConfirmado() {
  if (!funcionarioSeleccionado.value) return
  const id = funcionarioSeleccionado.value.id_personal
  const res = await personalStore.eliminarPersonal(id)
  if (res.success) {
    mostrarToast('Baja lógica aplicada al funcionario preservando su historial institucional.')
    await cerrarModales()
  } else {
    mostrarToast(res.error || 'No se pudo aplicar la baja lógica.', 'error')
  }
}

async function onReactivarPersonalConfirmado() {
  if (!funcionarioSeleccionado.value) return
  const id = funcionarioSeleccionado.value.id_personal
  const res = await personalStore.reactivarPersonal(id)
  if (res.success) {
    mostrarToast('Funcionario reactivado correctamente en la nómina institucional.')
    await cerrarModales()
  } else {
    mostrarToast(res.error || 'No se pudo reactivar al funcionario.', 'error')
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
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">
                U.E. Sanjinés 1 • SIE {{ CODIGO_SIE_INSTITUCIONAL }}
              </span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Docentes y Personal Institucional
            </h1>
            <p class="text-secondary small mb-0">
              Administración de nómina, fichas laborales y enrolamiento dactilar con lector USB DigitalPersona U.are.U 4500.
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
              placeholder="Buscar por nombre, CI, RDA, ítem, grado o especialidad..."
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
            <option value="Baja Lógica">Baja Lógica</option>
          </select>
        </div>

        <!-- Contador -->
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
              <th scope="col" class="ps-3" style="width: 26%">Funcionario Escolar</th>
              <th scope="col" style="width: 21%">Cargo & Asignatura / Grado</th>
              <th scope="col" style="width: 14%">Cédula / RDA</th>
              <th scope="col" style="width: 12%">Ítem & Carga</th>
              <th scope="col" style="width: 9%">Estado</th>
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
                <span class="small fw-semibold">Cargando nómina de personal...</span>
              </td>
            </tr>

            <tr v-else-if="personalStore.personalFiltrado.length === 0">
              <td colspan="7" class="text-center py-5 text-secondary">
                <UsersIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron funcionarios con los filtros indicados.</p>
              </td>
            </tr>

            <tr
              v-for="p in personalPaginado"
              :key="p.id_personal"
              :class="p.esBajaLogica() ? 'opacity-75' : ''"
            >
              <!-- Funcionario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-3">
                  <div
                    class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold small flex-shrink-0"
                    :class="p.esBajaLogica() ? 'bg-danger bg-opacity-75' : p.esDocente() ? 'bg-primary' : 'bg-secondary'"
                    style="width: 36px; height: 36px; font-size: 0.8rem"
                  >
                    {{ p.iniciales }}
                  </div>
                  <div class="text-truncate">
                    <span class="d-block fw-bold text-body small text-truncate">
                      {{ p.nombreCompleto }}
                    </span>
                    <small class="text-secondary" style="font-size: 0.72rem">
                      Servicio {{ p.servicio || '40112' }} • {{ p.nivel || 'Primario' }}
                    </small>
                  </div>
                </div>
              </td>

              <!-- Cargo & Asignatura / Grado -->
              <td>
                <span class="d-block small fw-semibold text-body">
                  {{ p.nombreCargo }}
                </span>
                <small
                  class="text-secondary d-block text-truncate"
                  style="font-size: 0.72rem; max-width: 220px"
                  :title="`${p.asignatura_grado || 'Sin asignación'} — ${obtenerEtiquetaEspecialidad(p.especialidad)}`"
                >
                  {{ p.asignatura_grado || p.especialidad || p.formacion }}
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
                  Ítem: {{ p.item ?? 'S/I' }}
                </span>
                <small class="text-secondary" style="font-size: 0.72rem">
                  {{ p.textoCargaHoraria }}
                </small>
              </td>

              <!-- Estado -->
              <td>
                <span
                  class="badge rounded-pill"
                  :class="claseBadgeEstado(p)"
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
                    :class="
                      p.esBajaLogica()
                        ? 'btn-outline-secondary opacity-50'
                        : p.tiene_huella
                          ? 'btn-outline-success'
                          : 'btn-outline-warning'
                    "
                    :disabled="p.esBajaLogica()"
                    @click.stop="abrirModalEnrolamiento(p)"
                    :title="
                      p.esBajaLogica()
                        ? 'Personal en Baja Lógica — reactive primero para gestionar huellas'
                        : p.tiene_huella
                          ? `Huella enrolada (${p.huellas}/3) — clic para administrar`
                          : 'Sin huella (clic para enrolar en U.are.U 4500)'
                    "
                  >
                    <FingerprintIcon :size="13" />
                    <span>{{ p.tiene_huella ? `Enrolado (${p.huellas}/3)` : 'Pendiente' }}</span>
                  </button>
                </AnimateIcon>
                <span
                  v-else
                  class="badge rounded-pill d-inline-flex align-items-center gap-1 border"
                  :class="p.tiene_huella ? 'bg-success-subtle text-success-emphasis border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border-warning-subtle'"
                >
                  <FingerprintIcon :size="13" />
                  <span>{{ p.tiene_huella ? `Enrolado (${p.huellas}/3)` : 'Pendiente' }}</span>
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
                  <!-- Si está en Baja Lógica: el botón de baja cambia a Reactivar -->
                  <AnimateIcon
                    v-if="!esModoLectura && p.esBajaLogica()"
                    animate-on-hover
                    animate-on-tap
                    complete-on-stop
                    as-child
                  >
                    <button
                      class="btn btn-outline-success"
                      @click.stop="confirmarReactivar(p)"
                      title="Reactivar funcionario"
                    >
                      <RefreshCwIcon :size="15" />
                    </button>
                  </AnimateIcon>
                  <AnimateIcon
                    v-else-if="!esModoLectura"
                    animate-on-hover
                    animate-on-tap
                    complete-on-stop
                    as-child
                  >
                    <button
                      class="btn btn-outline-danger"
                      :disabled="esPropiaFicha(p)"
                      @click.stop="confirmarEliminar(p)"
                      :title="
                        esPropiaFicha(p)
                          ? 'No puede dar de baja su propia ficha en sesión activa'
                          : 'Dar de baja funcionario'
                      "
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
      <TablePagination
        v-model:current-page="paginaPersonal"
        v-model:page-size="tamanoPaginaPersonal"
        :total-pages="totalPaginasPersonal"
        :total-items="totalPersonalPaginado"
        :page-size-options="opcionesTamanoPersonal"
        item-label="funcionarios"
        aria-label="Paginación de nómina de personal"
      />
    </div>

    <!-- MODAL 1: REGISTRO / EDICIÓN DE FUNCIONARIO (TODOS LOS CAMPOS 3FN)         -->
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
              <input v-model="formPersonal.nombres" type="text" maxlength="60" class="form-control form-control-sm" required />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Apellido Paterno *</label>
              <input v-model="formPersonal.apellido_paterno" type="text" maxlength="40" class="form-control form-control-sm" required />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Apellido Materno</label>
              <input v-model="formPersonal.apellido_materno" type="text" maxlength="40" class="form-control form-control-sm" />
            </div>

            <!-- Cédula, RDA, Celular -->
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Cédula de Identidad (CI) *</label>
              <input v-model="formPersonal.ci" type="text" maxlength="15" class="form-control form-control-sm" required />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Código RDA (Ministerio) *</label>
              <input v-model="formPersonal.rda" type="text" maxlength="15" class="form-control form-control-sm" required />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Celular</label>
              <input v-model="formPersonal.celular" type="text" maxlength="15" class="form-control form-control-sm" />
            </div>

            <!-- Cargo Institucional y Servicio Educativo / Nivel (3FN) -->
            <div class="col-md-6">
              <label class="form-label small fw-bold text-secondary">Cargo Institucional *</label>
              <select v-model="formPersonal.id_cargo" class="form-select form-select-sm">
                <optgroup v-if="cargosDocentes.length > 0" label="Personal Docente">
                  <option v-for="c in cargosDocentes" :key="c.id_cargo" :value="c.id_cargo">
                    {{ c.codigo_cargo ? `${c.codigo_cargo} — ` : '' }}{{ c.nombre_cargo }}
                  </option>
                </optgroup>
                <optgroup v-if="cargosAdministrativos.length > 0" label="Personal Administrativo">
                  <option v-for="c in cargosAdministrativos" :key="c.id_cargo" :value="c.id_cargo">
                    {{ c.codigo_cargo ? `${c.codigo_cargo} — ` : '' }}{{ c.nombre_cargo }}
                  </option>
                </optgroup>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold text-secondary">Servicio Educativo / Nivel *</label>
              <select v-model="formPersonal.servicio" class="form-select form-select-sm">
                <option
                  v-for="s in serviciosDisponibles"
                  :key="s.codigo_servicio"
                  :value="s.codigo_servicio"
                >
                  {{ s.codigo_servicio }} — {{ s.nivel }} ({{ s.descripcion }})
                </option>
              </select>
            </div>

            <!-- Especialidad (etiqueta legible, valor abreviado BDD) y Asignatura / Grado -->
            <div class="col-md-6">
              <label class="form-label small fw-bold text-secondary">Especialidad / Área</label>
              <div v-if="especialidadSelect === '__OTRA__'" class="input-group input-group-sm">
                <input
                  v-model="especialidadOtra"
                  type="text"
                  maxlength="50"
                  class="form-control"
                  placeholder="Escriba la especialidad..."
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary d-inline-flex align-items-center"
                  title="Volver a la lista de especialidades"
                  @click="volverAListaEspecialidad"
                >
                  <XIcon :size="14" />
                </button>
              </div>
              <select v-else v-model="especialidadSelect" class="form-select form-select-sm">
                <option value="">Sin especificar</option>
                <option v-for="esp in ESPECIALIDADES_CATALOGO" :key="esp.value" :value="esp.value">
                  {{ esp.label }}
                </option>
                <option value="__OTRA__">Otra especialidad (especificar)...</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold text-secondary">Asignatura / Grado o Función</label>
              <div v-if="asignaturaSelect === '__OTRA__'" class="input-group input-group-sm">
                <input
                  v-model="asignaturaOtra"
                  type="text"
                  maxlength="100"
                  class="form-control"
                  placeholder="Ej. MAEP 4° &quot;A&quot;, EFD (2-4) ABC..."
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary d-inline-flex align-items-center"
                  title="Volver a la lista de asignaturas y grados"
                  @click="volverAListaAsignatura"
                >
                  <XIcon :size="14" />
                </button>
              </div>
              <select v-else v-model="asignaturaSelect" class="form-select form-select-sm">
                <option value="">Sin especificar</option>
                <optgroup v-if="asignaturaValorActualBd" label="Asignación actual">
                  <option :value="asignaturaValorActualBd">{{ asignaturaValorActualBd }}</option>
                </optgroup>
                <optgroup
                  v-for="grupo in ASIGNATURAS_GRADOS_GRUPOS"
                  :key="grupo.label"
                  :label="grupo.label"
                >
                  <option v-for="asig in grupo.opciones" :key="asig" :value="asig">
                    {{ asig }}
                  </option>
                </optgroup>
                <option value="__OTRA__">Otra asignatura / grado (especificar)...</option>
              </select>
            </div>

            <!-- Formación, Categoría Escalafón, Años de Servicio -->
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Formación Profesional</label>
              <select v-model="formPersonal.formacion" class="form-select form-select-sm">
                <option v-for="f in formacionesDisponibles" :key="f" :value="f">
                  {{ f }}
                </option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Categoría Escalafón</label>
              <select v-model="formPersonal.categoria" class="form-select form-select-sm">
                <option v-for="cat in categoriasDisponibles" :key="cat.value" :value="cat.value">
                  {{ cat.label }}
                </option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Años de Servicio</label>
              <input v-model.number="formPersonal.anos_servicio" type="number" min="0" max="70" class="form-control form-control-sm" />
            </div>

            <!-- Ítem Presupuestario, Carga Horaria Mensual y Estado Laboral -->
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Ítem Presupuestario</label>
              <input
                v-model.number="formPersonal.item"
                type="number"
                min="1"
                class="form-control form-control-sm"
                :class="itemDuplicadoAviso ? 'is-invalid' : ''"
                placeholder="Ej. 6088"
              />
              <div v-if="itemDuplicadoAviso" class="invalid-feedback d-block" style="font-size: 0.72rem">
                {{ itemDuplicadoAviso }}
              </div>
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Carga Horaria Mensual</label>
              <input
                v-if="esCargoAdministrativo"
                type="text"
                class="form-control form-control-sm bg-body-secondary text-secondary"
                value="No aplica (Administrativo)"
                disabled
              />
              <template v-else>
                <div v-if="cargaHorariaSelect === '__OTRA__'" class="input-group input-group-sm">
                  <input
                    v-model.number="cargaHorariaOtra"
                    type="number"
                    min="0"
                    max="300"
                    class="form-control"
                    placeholder="Horas/mes"
                  />
                  <button
                    type="button"
                    class="btn btn-outline-secondary d-inline-flex align-items-center"
                    title="Volver a cargas horarias estándar"
                    @click="volverAListaCargaHoraria"
                  >
                    <XIcon :size="14" />
                  </button>
                </div>
                <select v-else v-model="cargaHorariaSelect" class="form-select form-select-sm">
                  <option value="">Sin asignar</option>
                  <option v-for="h in CARGAS_HORARIAS_ESTANDAR" :key="h" :value="String(h)">
                    {{ h }} hrs/mes
                  </option>
                  <option value="__OTRA__">Otra carga horaria...</option>
                </select>
              </template>
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-bold text-secondary">Estado Laboral</label>
              <select v-model="formPersonal.estado_laboral" class="form-select form-select-sm">
                <option value="Activo">Activo</option>
                <option value="Licencia">Licencia</option>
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
          :disabled="personalStore.isLoading || Boolean(itemDuplicadoAviso)"
          @click="onGuardarPersonal"
        >
          <span v-if="personalStore.isLoading" class="spinner-border spinner-border-sm me-1" role="status"></span>
          {{ esModoEdicion ? 'Guardar Cambios' : 'Registrar Funcionario' }}
        </button>
      </div>
    </BsModal>

    <!-- MODAL 2: ENROLAMIENTO BIOMÉTRICO REAL (DIGITALPERSONA U.are.U 4500)       -->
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
        <!-- Banner de Estado del Hardware DigitalPersona U.are.U 4500 -->
        <div
          class="alert d-flex align-items-center justify-content-between gap-2 py-2 px-3 mb-4 rounded-3 small"
          :class="
            bridgeConectado && lectorConectado
              ? 'alert-success'
              : bridgeConectado
                ? 'alert-warning'
                : 'alert-danger'
          "
        >
          <div class="d-flex align-items-center gap-2">
            <CircleCheckIcon v-if="bridgeConectado && lectorConectado" :size="17" class="flex-shrink-0" />
            <TriangleAlertIcon v-else-if="bridgeConectado" :size="17" class="flex-shrink-0" />
            <CircleAlertIcon v-else :size="17" class="flex-shrink-0" />
            <div>
              <strong v-if="bridgeConectado && lectorConectado">
                {{ lectorInfo?.producto || 'DigitalPersona U.are.U 4500' }} conectado
              </strong>
              <strong v-else-if="bridgeConectado">
                Agente biométrico activo — lector USB U.are.U 4500 no detectado
              </strong>
              <strong v-else>
                Agente biométrico local no iniciado (puerto 4150)
              </strong>
              <div v-if="bridgeConectado && lectorConectado && lectorInfo?.serial" class="font-monospace" style="font-size: 0.72rem">
                Serial: {{ lectorInfo.serial }}
              </div>
              <div v-else-if="!bridgeConectado" style="font-size: 0.74rem">
                Ejecute <code>npm run bridge</code> en <code>biometrico-api-sanjines</code> para enlazar el lector USB.
              </div>
            </div>
          </div>
          <button
            v-if="!(bridgeConectado && lectorConectado)"
            type="button"
            class="btn btn-xs btn-outline-dark rounded-pill flex-shrink-0"
            @click="verificarConexionLector"
          >
            Reintentar
          </button>
        </div>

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
                    :disabled="capturando"
                    @click="seleccionarDedo(d.id)"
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
                    :disabled="capturando"
                    @click="seleccionarDedo(d.id)"
                  >
                    <span v-if="dedosRegistrados.includes(d.id)" class="text-success fw-bold">✓</span>
                    <span>{{ d.nombre }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Dedos Registrados Actualmente en BD -->
            <div class="mt-4 pt-3 border-top">
              <span class="d-block small fw-bold text-secondary mb-2">
                Huellas registradas ({{ totalHuellasActual }} / 3):
              </span>
              <div v-if="dedosRegistrados.length === 0" class="small text-secondary fst-italic">
                Sin huellas registradas para este funcionario.
              </div>
              <div v-else class="d-flex flex-wrap gap-2">
                <span
                  v-for="dNum in dedosRegistrados"
                  :key="dNum"
                  class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 d-flex align-items-center gap-2 py-1 px-3"
                >
                  <span>{{ dedosCatalogo.find((x) => x.id === dNum)?.nombre || `Dedo ${dNum}` }}</span>
                  <button
                    v-if="!esModoLectura"
                    type="button"
                    class="btn-close btn-close-sm"
                    style="font-size: 0.5rem"
                    :disabled="capturando || eliminandoHuella"
                    @click.stop="solicitarEliminarHuella(dNum)"
                    title="Eliminar esta huella"
                  ></button>
                </span>
              </div>

              <!-- Espacio reservado fijo para confirmación inline sin alterar la altura del modal -->
              <div class="huella-confirm-slot mt-3">
                <div
                  v-if="dedoPendienteEliminar"
                  class="alert alert-danger border border-danger-subtle rounded-3 px-3 py-2 mb-0 small h-100 d-flex flex-column justify-content-between"
                  role="alert"
                >
                  <div>
                    <div class="fw-semibold lh-sm mb-1">
                      ¿Eliminar la huella de <strong>{{ dedoPendienteEliminar.nombre }}</strong>?
                    </div>
                    <p class="mb-0 text-secondary lh-sm" style="font-size: 0.74rem">
                      Se eliminará la huella dactilar y se liberará un cupo.
                    </p>
                  </div>
                  <div class="d-flex justify-content-end gap-2 mt-2">
                    <button
                      type="button"
                      class="btn btn-xs btn-outline-secondary rounded-pill px-3"
                      :disabled="eliminandoHuella"
                      @click="cancelarEliminarHuella"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      class="btn btn-xs btn-danger rounded-pill px-3"
                      :disabled="eliminandoHuella"
                      @click="confirmarEliminarHuella"
                    >
                      <span
                        v-if="eliminandoHuella"
                        class="spinner-border spinner-border-sm me-1"
                        role="status"
                      ></span>
                      <span>Sí, eliminar huella</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Sensor Óptico Real y Progreso de 4 Muestras -->
          <div class="col-md-5 text-center d-flex flex-column justify-content-between p-3 rounded-4 bg-body-tertiary border">
            <div>
              <span class="badge bg-primary text-uppercase mb-2">DigitalPersona U.are.U 4500</span>

              <div class="d-flex justify-content-center my-2">
                <div
                  class="rounded-4 border border-2 d-flex align-items-center justify-content-center overflow-hidden bg-body"
                  :class="
                    estadoTactil === 'completo'
                      ? 'border-success'
                      : estadoTactil === 'error'
                        ? 'border-danger'
                        : capturando
                          ? 'border-primary scanner-reading'
                          : 'border-secondary border-opacity-25'
                  "
                  style="width: 118px; height: 136px"
                >
                  <img
                    v-if="previewHuellaBase64"
                    :src="previewHuellaBase64"
                    alt="Vista previa dactilograma capturado"
                    class="w-100 h-100"
                    style="object-fit: contain; padding: 6px"
                  />
                  <FingerprintIcon
                    v-else
                    :size="64"
                    :class="capturando ? 'text-primary' : 'text-secondary opacity-75'"
                    :animate="capturando ? true : undefined"
                    :loop="capturando"
                    :loop-delay="700"
                  />
                </div>
              </div>

              <!-- Indicador discreto de las 4 pasadas reales -->
              <div class="d-flex justify-content-center gap-2 my-2">
                <span
                  v-for="idx in totalMuestrasRequeridas"
                  :key="idx"
                  class="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold"
                  :class="
                    pasoCaptura >= idx
                      ? 'bg-success text-white'
                      : capturando && pasoCaptura + 1 === idx
                        ? 'bg-primary bg-opacity-25 text-primary border border-primary'
                        : 'bg-secondary bg-opacity-10 text-secondary border'
                  "
                  style="width: 24px; height: 24px; font-size: 0.72rem"
                >
                  {{ pasoCaptura >= idx ? '✓' : idx }}
                </span>
              </div>

              <h6 class="fw-bold mb-1 text-body small">
                {{
                  capturando
                    ? `Capturando muestra ${pasoCaptura} de ${totalMuestrasRequeridas}...`
                    : capturaCompleta
                      ? `¡Huella capturada! (Calidad: ${calidadCaptura || 98}%)`
                      : 'Listo para capturar huella real'
                }}
              </h6>

              <p
                class="small mb-2"
                :class="errorSensor ? 'text-danger fw-semibold' : 'text-secondary'"
                style="font-size: 0.78rem; min-height: 2.6rem"
              >
                {{ errorSensor || mensajeSensor }}
              </p>

              <div class="progress mb-3" style="height: 8px">
                <div
                  class="progress-bar"
                  :class="capturaCompleta ? 'bg-success' : 'progress-bar-striped progress-bar-animated bg-primary'"
                  role="progressbar"
                  :style="{ width: `${Math.min(100, (pasoCaptura / totalMuestrasRequeridas) * 100)}%` }"
                ></div>
              </div>
            </div>

            <div class="d-flex flex-column gap-2">
              <button
                v-if="!capturaCompleta && !capturando"
                class="btn btn-primary btn-sm rounded-pill fw-bold"
                :disabled="!ES_ENTORNO_TEST && (!bridgeConectado || !lectorConectado)"
                @click="iniciarCaptura"
              >
                <span>Iniciar Captura ({{ totalMuestrasRequeridas }} Muestras)</span>
              </button>

              <button
                v-else-if="capturando"
                class="btn btn-outline-danger btn-sm rounded-pill fw-bold"
                @click="detenerCaptura"
              >
                <span class="spinner-border spinner-border-sm me-1" role="status"></span>
                <span>Detener Captura</span>
              </button>

              <template v-else>
                <button
                  class="btn btn-success btn-sm rounded-pill fw-bold"
                  :disabled="guardandoHuella"
                  @click="onGuardarHuella"
                >
                  <span v-if="guardandoHuella" class="spinner-border spinner-border-sm me-1" role="status"></span>
                  <span>Guardar Huella Dactilar</span>
                </button>
                <button
                  class="btn btn-outline-secondary btn-xs rounded-pill"
                  :disabled="guardandoHuella"
                  @click="iniciarCaptura"
                >
                  Capturar nuevamente
                </button>
              </template>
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
              <small class="text-secondary">
                Distrito Educativo Oruro • Código SIE: {{ CODIGO_SIE_INSTITUCIONAL }}
              </small>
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
            <h5 class="fw-bold mb-1 text-body">{{ funcionarioSeleccionado.nombreCompleto }}</h5>
            <span class="badge bg-secondary mb-2">{{ funcionarioSeleccionado.nombreCargo }}</span>
            <div class="small text-secondary mb-1">
              {{ funcionarioSeleccionado.cargo?.tipo_personal || 'Personal' }}
            </div>
            <div>
              <span class="badge rounded-pill" :class="claseBadgeEstado(funcionarioSeleccionado)">
                {{ funcionarioSeleccionado.estado_laboral }}
              </span>
            </div>
          </div>

          <div class="col-sm-8">
            <div class="row g-2 small">
              <div class="col-6">
                <span class="text-secondary d-block">Cédula de Identidad (CI):</span>
                <strong class="text-body fs-6">{{ funcionarioSeleccionado.ci }}</strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Código RDA Ministerial:</span>
                <strong class="text-body fs-6">{{ funcionarioSeleccionado.rda || 'No asignado' }}</strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Servicio Educativo / Nivel:</span>
                <strong class="text-body">
                  {{ funcionarioSeleccionado.servicio }} — {{ funcionarioSeleccionado.nivel }}
                </strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Asignatura / Grado o Función:</span>
                <strong class="text-body">{{ funcionarioSeleccionado.asignatura_grado || 'S/D' }}</strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Ítem Presupuestario:</span>
                <strong class="text-body">{{ funcionarioSeleccionado.item ?? 'S/I' }}</strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Carga Horaria Mensual:</span>
                <strong class="text-body">{{ funcionarioSeleccionado.textoCargaHoraria }}</strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Especialidad:</span>
                <strong class="text-body">{{ obtenerEtiquetaEspecialidad(funcionarioSeleccionado.especialidad) }}</strong>
              </div>
              <div class="col-6">
                <span class="text-secondary d-block">Formación Profesional:</span>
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
                <span class="text-secondary d-block">Huellas Biométricas:</span>
                <span class="badge" :class="funcionarioSeleccionado.tiene_huella ? 'bg-success' : 'bg-warning text-dark'">
                  {{
                    funcionarioSeleccionado.tiene_huella
                      ? `${funcionarioSeleccionado.huellas} de 3 registradas`
                      : 'Sin huella enrolada'
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BsModal>

    <!-- MODAL 4: CONFIRMACIÓN DE BAJA LÓGICA                                      -->
    <BsModal :model-value="modalEliminarAbierto && funcionarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
      <div class="p-3 rounded-circle bg-danger bg-opacity-10 text-danger d-inline-flex mx-auto mb-3">
        <Trash2Icon :size="32" animate />
      </div>
      <h5 class="fw-bold mb-1 text-body">¿Aplicar baja lógica?</h5>
      <p class="text-secondary small mb-4">
        El funcionario <strong>{{ funcionarioSeleccionado.nombreCompleto }}</strong> pasará a estado de <strong>Baja Lógica</strong> (se inactivarán su cuenta y horarios, preservando su historial).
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

    <!-- MODAL 5: CONFIRMACIÓN DE REACTIVACIÓN                                     -->
    <BsModal :model-value="modalReactivarAbierto && funcionarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
      <div class="p-3 rounded-circle bg-success bg-opacity-10 text-success d-inline-flex mx-auto mb-3">
        <RefreshCwIcon :size="32" animate />
      </div>
      <h5 class="fw-bold mb-1 text-body">¿Reactivar funcionario?</h5>
      <p class="text-secondary small mb-4">
        El funcionario <strong>{{ funcionarioSeleccionado.nombreCompleto }}</strong> volverá a estado <strong>Activo</strong> en la nómina institucional.
      </p>
      <div class="d-flex gap-2 justify-content-center">
        <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
          Cancelar
        </button>
        <button class="btn btn-sm btn-success rounded-pill px-3" @click="onReactivarPersonalConfirmado">
          Confirmar Reactivación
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
.huella-confirm-slot {
  height: 98px;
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
