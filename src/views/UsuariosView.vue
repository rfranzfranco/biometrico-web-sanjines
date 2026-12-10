<script setup>
import BsModal from '../components/BsModal.vue'
import TablePagination from '../components/TablePagination.vue'
import { usePagination } from '../composables/usePagination'
import { useToast } from '../composables/useToast'
import { ref, computed, onMounted } from 'vue'
import { Rol } from '../models/Rol'
import { useUsuarioStore } from '../stores/usuarioStore'
import { usePersonalStore } from '../stores/personalStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  PencilIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  UserCogIcon,
  UserIcon,
  UserPlusIcon,
  XIcon,
} from '../components/animate-ui/icons'

const usuarioStore = useUsuarioStore()
const personalStore = usePersonalStore()
const authStore = useAuthStore()
const esModoLectura = computed(() => authStore.isDirectora)
const rolesDisponibles = computed(() => usuarioStore.roles)

const {
  currentPage: paginaUsuarios,
  pageSize: tamanoPaginaUsuarios,
  pageSizeOptions: opcionesTamanoUsuarios,
  totalItems: totalUsuariosPaginados,
  totalPages: totalPaginasUsuarios,
  paginatedItems: usuariosPaginados,
} = usePagination(() => usuarioStore.usuariosFiltrados, {
  initialPageSize: 10,
  resetDeps: [
    () => usuarioStore.filtroTexto,
    () => usuarioStore.filtroRol,
    () => usuarioStore.filtroEstado,
  ],
})

const modalCrearAbierto = ref(false)
const modalEditarAbierto = ref(false)
const modalResetClaveAbierto = ref(false)
const modalEliminarAbierto = ref(false)
const modalReactivarAbierto = ref(false)

const usuarioSeleccionado = ref(null)
const nuevaClaveInput = ref('')
const confirmarClaveInput = ref('')
const mostrarClaveCrear = ref(false)
const mostrarClaveReset = ref(false)
const errorValidacion = ref('')
const respaldoCredenciales = ref(null)
const copiadoRespaldo = ref(false)

const DOMINIO_INSTITUCIONAL = 'sanjines1.edu.bo'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function esCorreoValido(valor) {
  return Boolean(valor) && valor.length <= 120 && EMAIL_REGEX.test(valor)
}

async function copiarRespaldoCredenciales() {
  const r = respaldoCredenciales.value
  if (!r) return
  const texto = [
    'BioCheck Sanjinés — Acceso Institucional',
    `Correo: ${r.correo}`,
    `Contraseña temporal: ${r.clave_temporal}`,
    `Enlace de acceso: ${r.enlace_login}`,
  ].join('\n')

  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto)
    } else {
      const area = document.createElement('textarea')
      area.value = texto
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    copiadoRespaldo.value = true
    mostrarToast('Credenciales copiadas al portapapeles.')
  } catch {
    mostrarToast('No se pudo copiar automáticamente. Copie los datos de la tarjeta.', 'error')
  }
}

function cerrarRespaldoCredenciales() {
  respaldoCredenciales.value = null
  copiadoRespaldo.value = false
}

const { mostrarToast } = useToast()

// Formularios alineados 1:1 con t_usuario
const formCrear = ref({
  id_personal: '',
  nombre_usuario: '',
  id_rol: 4,
  clave: '',
  estado: 'Activo',
})

const formEditar = ref({
  id_usuario: null,
  nombre_usuario: '',
  id_rol: 4,
  estado: 'Activo',
})

// Funcionarios activos o en licencia sin cuenta asignada (relación estricta 1:1)
const personalDisponible = computed(() => {
  const idsConCuenta = new Set(usuarioStore.usuariosList.map((u) => Number(u.id_personal)))
  return personalStore.personalList.filter(
    (p) => !idsConCuenta.has(Number(p.id_personal)) && !p.esBajaLogica(),
  )
})

const claveValida = computed(() => {
  return (
    nuevaClaveInput.value.trim().length >= 6 &&
    confirmarClaveInput.value.trim().length >= 6 &&
    nuevaClaveInput.value.trim() === confirmarClaveInput.value.trim()
  )
})

const clavesNoCoinciden = computed(() => {
  return (
    confirmarClaveInput.value.length > 0 &&
    nuevaClaveInput.value !== confirmarClaveInput.value
  )
})

function esPropiaCuenta(u) {
  return Number(authStore.currentUser?.id_usuario) === Number(u?.id_usuario)
}

function normalizarSegmentoUsuario(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function generarClaveTemporal(p) {
  if (!p) return ''
  const primerNombre = normalizarSegmentoUsuario(String(p.nombres || '').trim().split(/\s+/)[0])
  const ciLimpio = normalizarSegmentoUsuario(p.ci)
  return `${primerNombre}${ciLimpio}`
}

function claseBadgeEstado(u) {
  if (u.estaActivo()) {
    return 'bg-success bg-opacity-10 text-success border border-success border-opacity-25'
  }
  if (u.estaSuspendido()) {
    return 'bg-warning bg-opacity-10 text-warning-emphasis border border-warning border-opacity-25'
  }
  return 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25'
}

onMounted(async () => {
  await Promise.all([
    usuarioStore.cargarUsuarios(),
    usuarioStore.cargarRoles(),
    personalStore.cargarPersonal(),
  ])
})

function cerrarModales() {
  modalCrearAbierto.value = false
  modalEditarAbierto.value = false
  modalResetClaveAbierto.value = false
  modalEliminarAbierto.value = false
  modalReactivarAbierto.value = false
  usuarioSeleccionado.value = null
  errorValidacion.value = ''
  nuevaClaveInput.value = ''
  confirmarClaveInput.value = ''
  mostrarClaveCrear.value = false
  mostrarClaveReset.value = false
}

function nombreFuncionarioVinculado(u) {
  return u?.personal?.nombreCompleto || (u?.nombres ? u.nombreCompleto : 'Funcionario no disponible')
}

function abrirCrearUsuario() {
  if (esModoLectura.value) return
  errorValidacion.value = ''
  mostrarClaveCrear.value = false
  const idPersonalInicial = personalDisponible.value[0]?.id_personal || ''
  formCrear.value = {
    id_personal: idPersonalInicial,
    nombre_usuario: '',
    id_rol: 4,
    clave: '',
    estado: 'Activo',
  }
  if (idPersonalInicial) {
    onPersonalSeleccionado(idPersonalInicial)
  }
  modalCrearAbierto.value = true
}

function onPersonalSeleccionado(id) {
  const p = personalStore.personalList.find((x) => Number(x.id_personal) === Number(id))
  if (p) {
    const primerNombre = normalizarSegmentoUsuario(String(p.nombres || '').trim().split(/\s+/)[0])
    const primerApellido = normalizarSegmentoUsuario(p.apellido_paterno)
    const prefijo = [primerNombre, primerApellido].filter(Boolean).join('.')
    formCrear.value.nombre_usuario = prefijo
      ? `${prefijo}@${DOMINIO_INSTITUCIONAL}`.slice(0, 120)
      : ''
    formCrear.value.id_rol = Rol.inferirIdRolPorCargo(p.id_cargo)
    formCrear.value.clave = generarClaveTemporal(p)
  }
}

async function onGuardarCrear() {
  errorValidacion.value = ''
  const correoLimpio = formCrear.value.nombre_usuario.trim().toLowerCase()
  const claveTemporal = formCrear.value.clave.trim()

  if (!formCrear.value.id_personal) {
    errorValidacion.value = 'Debe seleccionar un funcionario escolar para vincular la cuenta.'
    return
  }
  if (!esCorreoValido(correoLimpio)) {
    errorValidacion.value =
      'Debe ingresar un correo electrónico válido (máximo 120 caracteres).'
    return
  }
  if (!claveTemporal || claveTemporal.length < 6) {
    errorValidacion.value = 'La contraseña temporal debe tener al menos 6 caracteres.'
    return
  }

  const res = await usuarioStore.guardarUsuario({
    ...formCrear.value,
    nombre_usuario: correoLimpio,
    clave: claveTemporal,
  })
  if (res.success) {
    if (res.notificacion_correo?.enviado) {
      cerrarRespaldoCredenciales()
      mostrarToast(`Cuenta creada y credenciales enviadas a ${correoLimpio}.`)
    } else {
      copiadoRespaldo.value = false
      respaldoCredenciales.value = {
        tipo: 'creacion',
        funcionario: nombreFuncionarioVinculado(res.usuario),
        correo: res.respaldo_credenciales?.correo || correoLimpio,
        clave_temporal: res.respaldo_credenciales?.clave_temporal || claveTemporal,
        enlace_login:
          res.respaldo_credenciales?.enlace_login ||
          res.notificacion_correo?.enlace_login ||
          `${window.location.origin}/login?email=${encodeURIComponent(correoLimpio)}`,
        detalle:
          res.notificacion_correo?.detalle ||
          'Comparta estas credenciales con el funcionario para su ingreso al sistema. Por seguridad, esta información se muestra una sola vez.',
      }
      mostrarToast('Cuenta creada correctamente.')
    }
    cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Ocurrió un error al crear la cuenta.'
  }
}

function abrirEditarUsuario(u) {
  if (esModoLectura.value) return
  usuarioSeleccionado.value = u
  errorValidacion.value = ''
  formEditar.value = {
    id_usuario: u.id_usuario,
    nombre_usuario: u.nombre_usuario,
    id_rol: u.id_rol,
    estado: u.estado,
  }
  modalEditarAbierto.value = true
}

async function onGuardarEditar() {
  errorValidacion.value = ''
  const correoLimpio = formEditar.value.nombre_usuario.trim().toLowerCase()
  if (!esCorreoValido(correoLimpio)) {
    errorValidacion.value =
      'Debe ingresar un correo electrónico válido (máximo 120 caracteres).'
    return
  }

  const res = await usuarioStore.guardarUsuario({
    ...formEditar.value,
    nombre_usuario: correoLimpio,
  })
  if (res.success) {
    mostrarToast('Cuenta de usuario actualizada correctamente.')
    cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Error al actualizar la cuenta.'
  }
}

function abrirResetClave(u) {
  if (esModoLectura.value || u.estaInactivo()) return
  usuarioSeleccionado.value = u
  nuevaClaveInput.value = ''
  confirmarClaveInput.value = ''
  mostrarClaveReset.value = false
  errorValidacion.value = ''
  modalResetClaveAbierto.value = true
}

async function onConfirmarResetClave() {
  errorValidacion.value = ''
  if (!claveValida.value) {
    errorValidacion.value = 'Las contraseñas deben coincidir y tener al menos 6 caracteres.'
    return
  }

  const cuentaObjetivo = usuarioSeleccionado.value
  const nuevaClave = nuevaClaveInput.value.trim()
  const res = await usuarioStore.resetearClave(cuentaObjetivo.id_usuario, nuevaClave)
  if (res.success) {
    if (res.notificacion_correo?.enviado) {
      cerrarRespaldoCredenciales()
      mostrarToast(`Contraseña restablecida y enviada a ${cuentaObjetivo.nombre_usuario}.`)
    } else {
      copiadoRespaldo.value = false
      respaldoCredenciales.value = {
        tipo: 'restablecimiento',
        funcionario: nombreFuncionarioVinculado(cuentaObjetivo),
        correo: res.respaldo_credenciales?.correo || cuentaObjetivo.nombre_usuario,
        clave_temporal: res.respaldo_credenciales?.clave_temporal || nuevaClave,
        enlace_login:
          res.respaldo_credenciales?.enlace_login ||
          res.notificacion_correo?.enlace_login ||
          `${window.location.origin}/login?email=${encodeURIComponent(cuentaObjetivo.nombre_usuario)}`,
        detalle:
          res.notificacion_correo?.detalle ||
          'Comparta la nueva contraseña temporal con el funcionario. Por seguridad, esta información se muestra una sola vez.',
      }
      mostrarToast('Contraseña restablecida correctamente.')
    }
    cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Error al restablecer contraseña.'
  }
}

function confirmarEliminarUsuario(u) {
  if (esModoLectura.value) return
  if (u.estaInactivo()) {
    mostrarToast('Esta cuenta ya se encuentra en estado Inactivo (baja lógica).', 'info')
    return
  }
  if (esPropiaCuenta(u)) {
    mostrarToast('No puede dar de baja su propia cuenta en sesión.', 'error')
    return
  }
  usuarioSeleccionado.value = u
  modalEliminarAbierto.value = true
}

async function onConfirmarEliminarUsuario() {
  if (!usuarioSeleccionado.value) return
  const res = await usuarioStore.eliminarUsuario(
    usuarioSeleccionado.value.id_usuario,
    authStore.currentUser?.id_usuario,
  )
  if (res.success) {
    mostrarToast('Baja lógica aplicada a la cuenta preservando su historial.')
    cerrarModales()
  } else {
    mostrarToast(res.error || 'Error al dar de baja la cuenta.', 'error')
  }
}

function confirmarReactivarUsuario(u) {
  if (esModoLectura.value || !u.estaInactivo()) return
  usuarioSeleccionado.value = u
  modalReactivarAbierto.value = true
}

async function onConfirmarReactivarUsuario() {
  if (!usuarioSeleccionado.value) return
  const res = await usuarioStore.reactivarUsuario(usuarioSeleccionado.value.id_usuario)
  if (res.success) {
    mostrarToast('Cuenta de usuario reactivada correctamente.')
    cerrarModales()
  } else {
    mostrarToast(res.error || 'No se pudo reactivar la cuenta.', 'error')
  }
}
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">

    <!-- 0. ENCABEZADO INSTITUCIONAL UNIFICADO Y KPIS                              -->
    <header class="card border shadow-xs rounded-4 p-3 p-sm-4 bg-body">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div class="d-flex align-items-start gap-3">
          <div class="icon-box-sanjines">
            <UserCogIcon :size="24" animate-on-view />
          </div>
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">Seguridad y Acceso</span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">U.E. Sanjinés 1</span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Gestión de Usuarios
            </h1>
            <p class="text-secondary small mb-0">
              Administración de cuentas de acceso al sistema, roles institucionales y permisos (una cuenta por funcionario).
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <AnimateIcon v-if="!esModoLectura" animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              class="btn btn-sm btn-primary d-flex align-items-center gap-2 rounded-3 px-3 py-2 fw-bold shadow-xs"
              @click="abrirCrearUsuario"
            >
              <UserPlusIcon :size="16" />
              <span>Nueva Cuenta</span>
            </button>
          </AnimateIcon>
          <span v-else class="badge bg-info-subtle text-info-emphasis border border-info-subtle px-3 py-2">
            Solo lectura (Dirección)
          </span>
        </div>
      </div>
    </header>

    <!-- KPIs Rápidos (4 estados reales de t_usuario) -->
    <div class="row g-3">
      <div class="col-6 col-lg-3">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Cuentas Registradas</div>
          <div class="fs-4 fw-bold text-primary">{{ usuarioStore.totalUsuarios }}</div>
          <small class="text-secondary">Total en el sistema</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Cuentas Activas</div>
          <div class="fs-4 fw-bold text-success">{{ usuarioStore.totalActivos }}</div>
          <small class="text-secondary">Acceso habilitado</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Suspendidas</div>
          <div class="fs-4 fw-bold text-warning-emphasis">{{ usuarioStore.totalSuspendidos }}</div>
          <small class="text-secondary">Bloqueo temporal</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Inactivas (Baja)</div>
          <div class="fs-4 fw-bold text-danger">{{ usuarioStore.totalInactivos }}</div>
          <small class="text-secondary">Baja lógica aplicada</small>
        </div>
      </div>
    </div>

    <!-- 1. TARJETA ÚNICA DE CREDENCIALES TEMPORALES                               -->
    <div
      v-if="respaldoCredenciales && !esModoLectura"
      class="card border border-primary-subtle rounded-4 shadow-xs bg-body p-3 p-sm-4 no-print"
      role="status"
      aria-live="polite"
    >
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-3">
        <div class="d-flex flex-column gap-1">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle fw-semibold">
              Credenciales de acceso temporal
            </span>
            <strong class="text-body small">
              {{
                respaldoCredenciales.tipo === 'restablecimiento'
                  ? 'Nueva clave generada para'
                  : 'Cuenta habilitada para'
              }}
              {{ respaldoCredenciales.funcionario }}
            </strong>
          </div>
          <p class="small text-secondary mb-2">{{ respaldoCredenciales.detalle }}</p>
          <div class="row g-2 small">
            <div class="col-md-4">
              <span class="text-secondary d-block">Correo de acceso</span>
              <strong class="font-monospace text-body text-break">{{ respaldoCredenciales.correo }}</strong>
            </div>
            <div class="col-md-3">
              <span class="text-secondary d-block">Contraseña temporal</span>
              <strong class="font-monospace text-primary">{{ respaldoCredenciales.clave_temporal }}</strong>
            </div>
            <div class="col-md-5">
              <span class="text-secondary d-block">Enlace directo</span>
              <span class="font-monospace text-body text-break">
                {{ decodeURIComponent(respaldoCredenciales.enlace_login) }}
              </span>
            </div>
          </div>
        </div>
        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <button
            type="button"
            class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold"
            @click="copiarRespaldoCredenciales"
          >
            {{ copiadoRespaldo ? 'Credenciales copiadas' : 'Copiar credenciales' }}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary rounded-pill px-3"
            @click="cerrarRespaldoCredenciales"
          >
            Ocultar
          </button>
        </div>
      </div>
    </div>

    <!-- 1. BARRA DE BÚSQUEDA Y FILTROS                                            -->
    <div class="card border shadow-xs rounded-4 p-3 bg-body">
      <div class="row g-2 align-items-center">
        <div class="col-md-5">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary text-secondary">
              <SearchIcon :size="14" />
            </span>
            <input
              v-model="usuarioStore.filtroTexto"
              type="text"
              class="form-control"
              placeholder="Buscar por correo electrónico, funcionario o CI..."
            />
            <AnimateIcon v-if="usuarioStore.filtroTexto" animate-on-hover animate-on-tap complete-on-stop as-child>
              <button
                type="button"
                class="btn btn-outline-secondary"
                @click="usuarioStore.filtroTexto = ''"
              >
                <XIcon :size="14" />
              </button>
            </AnimateIcon>
          </div>
        </div>

        <div class="col-sm-6 col-md-3">
          <select v-model="usuarioStore.filtroRol" class="form-select form-select-sm">
            <option value="Todos">Todos los roles</option>
            <option v-for="r in rolesDisponibles" :key="r.id_rol" :value="r.nombre_rol">
              {{ r.nombre_rol }}
            </option>
          </select>
        </div>

        <div class="col-sm-6 col-md-2">
          <select v-model="usuarioStore.filtroEstado" class="form-select form-select-sm">
            <option value="Todos">Todos los estados</option>
            <option value="Activo">Activos</option>
            <option value="Suspendido">Suspendidos</option>
            <option value="Inactivo">Inactivos (Baja)</option>
          </select>
        </div>

        <div class="col-md-2 text-md-end text-secondary small fw-semibold">
          {{ usuarioStore.usuariosFiltrados.length }} cuentas
        </div>
      </div>
    </div>

    <!-- 2. TABLA DE CUENTAS DE USUARIO                                            -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 30%">Correo Electrónico</th>
              <th scope="col" style="width: 26%">Funcionario Vinculado</th>
              <th scope="col" style="width: 15%">Rol Institucional</th>
              <th scope="col" style="width: 12%">Estado</th>
              <th scope="col" class="text-end pe-3" style="width: 17%">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="usuarioStore.errorMessage && usuarioStore.usuariosList.length === 0">
              <td colspan="5" class="text-center py-5">
                <div class="alert alert-danger d-inline-flex flex-column align-items-center gap-2 mb-0 px-4 py-3" role="alert">
                  <span class="fw-semibold small">{{ usuarioStore.errorMessage }}</span>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger rounded-pill px-3"
                    @click="usuarioStore.cargarUsuarios()"
                  >
                    Reintentar conexión
                  </button>
                </div>
              </td>
            </tr>

            <tr v-else-if="usuarioStore.isLoading && usuarioStore.usuariosList.length === 0">
              <td colspan="5" class="text-center py-5 text-secondary">
                <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                <span class="small fw-semibold">Cargando cuentas de usuario...</span>
              </td>
            </tr>

            <tr v-else-if="usuarioStore.usuariosFiltrados.length === 0">
              <td colspan="5" class="text-center py-5 text-secondary">
                <UserCogIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron cuentas con los criterios indicados.</p>
              </td>
            </tr>

            <tr
              v-for="u in usuariosPaginados"
              :key="u.id_usuario"
              :class="u.estaInactivo() ? 'opacity-75' : ''"
            >
              <!-- Usuario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-3">
                  <div
                    class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold small flex-shrink-0"
                    :class="
                      u.estaInactivo()
                        ? 'bg-secondary bg-opacity-75'
                        : u.nombreRol === 'Administrador'
                          ? 'bg-danger'
                          : u.nombreRol === 'Directora'
                            ? 'bg-primary'
                            : 'bg-secondary'
                    "
                    style="width: 34px; height: 34px"
                  >
                    <UserIcon :size="16" />
                  </div>
                  <div>
                    <span class="d-block font-monospace fw-bold small text-body">
                      {{ u.nombre_usuario }}
                      <span
                        v-if="esPropiaCuenta(u)"
                        class="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle ms-1"
                        style="font-size: 0.62rem"
                      >
                        Sesión actual
                      </span>
                    </span>
                    <small class="text-secondary" style="font-size: 0.72rem">
                      Último acceso: {{ u.ultimo_acceso || 'Sin registro previo' }}
                    </small>
                  </div>
                </div>
              </td>

              <!-- Funcionario Vinculado -->
              <td>
                <span class="d-block fw-semibold text-body small">
                  {{ nombreFuncionarioVinculado(u) }}
                </span>
                <small class="text-secondary" style="font-size: 0.72rem">
                  CI: {{ u.personal?.ci || 'S/D' }} • {{ u.personal?.nombreCargo || 'Personal' }}
                </small>
              </td>

              <!-- Rol -->
              <td>
                <span
                  class="badge text-uppercase"
                  :class="{
                    'bg-danger': u.nombreRol === 'Administrador',
                    'bg-primary': u.nombreRol === 'Directora',
                    'bg-secondary': u.nombreRol === 'Secretaria',
                    'bg-success': u.nombreRol === 'Docente',
                  }"
                  style="font-size: 0.7rem"
                >
                  {{ u.nombreRol }}
                </span>
              </td>

              <!-- Estado -->
              <td>
                <span
                  class="badge rounded-pill"
                  :class="claseBadgeEstado(u)"
                  style="font-size: 0.7rem"
                >
                  {{ u.estado }}
                </span>
              </td>

              <!-- Acciones -->
              <td class="text-end pe-3">
                <div v-if="!esModoLectura" class="btn-group btn-group-icon">
                  <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      class="btn btn-outline-warning"
                      :disabled="u.estaInactivo()"
                      @click="abrirResetClave(u)"
                      :title="
                        u.estaInactivo()
                          ? 'Reactive la cuenta antes de restablecer la contraseña'
                          : 'Restablecer contraseña'
                      "
                    >
                      <KeyRoundIcon :size="15" />
                    </button>
                  </AnimateIcon>
                  <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      class="btn btn-outline-primary"
                      @click="abrirEditarUsuario(u)"
                      title="Editar cuenta"
                    >
                      <PencilIcon :size="15" />
                    </button>
                  </AnimateIcon>
                  <!-- Si la cuenta está Inactiva (Baja Lógica): el botón cambia a Reactivar -->
                  <AnimateIcon
                    v-if="u.estaInactivo()"
                    animate-on-hover
                    animate-on-tap
                    complete-on-stop
                    as-child
                  >
                    <button
                      class="btn btn-outline-success"
                      @click="confirmarReactivarUsuario(u)"
                      title="Reactivar cuenta"
                    >
                      <RefreshCwIcon :size="15" />
                    </button>
                  </AnimateIcon>
                  <AnimateIcon
                    v-else
                    animate-on-hover
                    animate-on-tap
                    complete-on-stop
                    as-child
                  >
                    <button
                      class="btn btn-outline-danger"
                      :disabled="esPropiaCuenta(u)"
                      @click="confirmarEliminarUsuario(u)"
                      :title="
                        esPropiaCuenta(u)
                          ? 'No puede dar de baja su propia cuenta en sesión activa'
                          : 'Dar de baja cuenta'
                      "
                    >
                      <Trash2Icon :size="15" />
                    </button>
                  </AnimateIcon>
                </div>
                <span v-else class="text-secondary small">Solo lectura</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <TablePagination
        v-model:current-page="paginaUsuarios"
        v-model:page-size="tamanoPaginaUsuarios"
        :total-pages="totalPaginasUsuarios"
        :total-items="totalUsuariosPaginados"
        :page-size-options="opcionesTamanoUsuarios"
        item-label="cuentas"
        aria-label="Paginación de cuentas de usuario"
      />
    </div>

    <!-- MODAL 1: CREAR CUENTA DE USUARIO                                          -->
    <BsModal :model-value="modalCrearAbierto" @update:model-value="cerrarModales()" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <h5 class="modal-title fw-bold text-body">Crear Cuenta de Usuario</h5>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="modal-body p-4">
        <div v-if="errorValidacion" class="alert alert-danger py-2 small mb-3">
          {{ errorValidacion }}
        </div>

        <div v-if="personalDisponible.length === 0" class="alert alert-info py-2 small mb-0">
          Todos los funcionarios activos ya cuentan con una cuenta asignada.
        </div>

        <form v-else @submit.prevent="onGuardarCrear">
          <div class="row g-3">
            <!-- Funcionario disponible -->
            <div class="col-12">
              <label class="form-label small fw-bold text-secondary">Funcionario Escolar (Sin cuenta previa) *</label>
              <select
                v-model="formCrear.id_personal"
                class="form-select form-select-sm"
                @change="onPersonalSeleccionado($event.target.value)"
                required
              >
                <option value="" disabled>Seleccione funcionario...</option>
                <option
                  v-for="p in personalDisponible"
                  :key="p.id_personal"
                  :value="p.id_personal"
                >
                  {{ p.nombreCompleto }} ({{ p.nombreCargo }} • CI: {{ p.ci }})
                </option>
              </select>
            </div>

            <!-- Correo Electrónico -->
            <div class="col-md-7">
              <label class="form-label small fw-bold text-secondary">Correo Electrónico *</label>
              <input
                v-model="formCrear.nombre_usuario"
                type="email"
                maxlength="120"
                autocomplete="off"
                spellcheck="false"
                class="form-control form-control-sm font-monospace"
                placeholder="nombre.apellido@sanjines1.edu.bo"
                required
              />
            </div>

            <!-- Rol -->
            <div class="col-md-5">
              <label class="form-label small fw-bold text-secondary">Rol de Seguridad *</label>
              <select v-model="formCrear.id_rol" class="form-select form-select-sm">
                <option v-for="r in rolesDisponibles" :key="r.id_rol" :value="r.id_rol">
                  {{ r.nombre_rol }}
                </option>
              </select>
            </div>

            <!-- Clave temporal -->
            <div class="col-12">
              <label class="form-label small fw-bold text-secondary">Contraseña Temporal *</label>
              <div class="input-group input-group-sm">
                <input
                  v-model="formCrear.clave"
                  :type="mostrarClaveCrear ? 'text' : 'password'"
                  class="form-control font-monospace"
                  required
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary d-inline-flex align-items-center"
                  :title="mostrarClaveCrear ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  @click="mostrarClaveCrear = !mostrarClaveCrear"
                >
                  <EyeOffIcon v-if="mostrarClaveCrear" :size="15" />
                  <EyeIcon v-else :size="15" />
                </button>
              </div>
              <small class="text-secondary" style="font-size: 0.72rem">
                Generada automáticamente: primer nombre seguido del CI (mínimo 6 caracteres).
              </small>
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
          :disabled="usuarioStore.isLoading || personalDisponible.length === 0"
          @click="onGuardarCrear"
        >
          <span v-if="usuarioStore.isLoading" class="spinner-border spinner-border-sm me-1" role="status"></span>
          Crear Cuenta
        </button>
      </div>
    </BsModal>

    <!-- MODAL 1.5: EDITAR CUENTA DE USUARIO                                       -->
    <BsModal :model-value="modalEditarAbierto && usuarioSeleccionado" @update:model-value="cerrarModales()" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <h5 class="modal-title fw-bold text-body">Editar Cuenta de Usuario</h5>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="modal-body p-4">
        <div v-if="errorValidacion" class="alert alert-danger py-2 small mb-3">
          {{ errorValidacion }}
        </div>

        <form @submit.prevent="onGuardarEditar">
          <div class="row g-3">
            <div class="col-12">
              <span class="small text-secondary d-block">Funcionario Vinculado:</span>
              <strong class="text-body fs-6">{{ nombreFuncionarioVinculado(usuarioSeleccionado) }}</strong>
            </div>

            <div class="col-md-7">
              <label class="form-label small fw-bold text-secondary">Correo Electrónico *</label>
              <input
                v-model="formEditar.nombre_usuario"
                type="email"
                maxlength="120"
                autocomplete="off"
                spellcheck="false"
                class="form-control form-control-sm font-monospace"
                placeholder="nombre.apellido@sanjines1.edu.bo"
                required
              />
            </div>

            <div class="col-md-5">
              <label class="form-label small fw-bold text-secondary">Rol de Seguridad *</label>
              <select
                v-model="formEditar.id_rol"
                class="form-select form-select-sm"
                :disabled="esPropiaCuenta(usuarioSeleccionado)"
              >
                <option v-for="r in rolesDisponibles" :key="r.id_rol" :value="r.id_rol">
                  {{ r.nombre_rol }}
                </option>
              </select>
            </div>

            <div class="col-12">
              <label class="form-label small fw-bold text-secondary">Estado de la Cuenta</label>
              <select
                v-model="formEditar.estado"
                class="form-select form-select-sm"
                :disabled="esPropiaCuenta(usuarioSeleccionado)"
              >
                <option value="Activo">Activo</option>
                <option value="Suspendido">Suspendido</option>
                <option value="Inactivo">Inactivo (Baja Lógica)</option>
              </select>
              <small v-if="esPropiaCuenta(usuarioSeleccionado)" class="text-secondary" style="font-size: 0.72rem">
                No puede cambiar el rol ni desactivar su propia cuenta en sesión activa.
              </small>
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
          :disabled="usuarioStore.isLoading"
          @click="onGuardarEditar"
        >
          <span v-if="usuarioStore.isLoading" class="spinner-border spinner-border-sm me-1" role="status"></span>
          Guardar Cambios
        </button>
      </div>
    </BsModal>

    <!-- MODAL 2: RESTABLECER CONTRASEÑA                                           -->
    <BsModal :model-value="modalResetClaveAbierto && usuarioSeleccionado" @update:model-value="cerrarModales()" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <div class="d-flex align-items-center gap-2">
          <KeyRoundIcon :size="20" animate class="text-warning" />
          <h5 class="modal-title fw-bold text-body">Restablecer Contraseña</h5>
        </div>
        <button type="button" class="btn-close" @click="cerrarModales"></button>
      </div>

      <div class="modal-body p-4">
        <div v-if="errorValidacion" class="alert alert-danger py-2 small mb-3">
          {{ errorValidacion }}
        </div>

        <p class="small text-secondary mb-3">
          Correo: <strong class="text-body font-monospace">{{ usuarioSeleccionado.nombre_usuario }}</strong> ({{ nombreFuncionarioVinculado(usuarioSeleccionado) }})
        </p>

        <div class="d-flex flex-column gap-3">
          <div>
            <label class="form-label small fw-bold text-secondary">Nueva Contraseña (mínimo 6 caracteres) *</label>
            <div class="input-group input-group-sm">
              <input
                v-model="nuevaClaveInput"
                :type="mostrarClaveReset ? 'text' : 'password'"
                class="form-control font-monospace"
                placeholder="••••••••"
              />
              <button
                type="button"
                class="btn btn-outline-secondary d-inline-flex align-items-center"
                :title="mostrarClaveReset ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                @click="mostrarClaveReset = !mostrarClaveReset"
              >
                <EyeOffIcon v-if="mostrarClaveReset" :size="15" />
                <EyeIcon v-else :size="15" />
              </button>
            </div>
          </div>

          <div>
            <label class="form-label small fw-bold text-secondary">Confirmar Contraseña *</label>
            <input
              v-model="confirmarClaveInput"
              :type="mostrarClaveReset ? 'text' : 'password'"
              class="form-control form-control-sm font-monospace"
              :class="clavesNoCoinciden ? 'is-invalid' : ''"
              placeholder="••••••••"
            />
            <div v-if="clavesNoCoinciden" class="invalid-feedback d-block" style="font-size: 0.74rem">
              Las contraseñas no coinciden.
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-sm btn-warning rounded-pill px-4 fw-bold"
          :disabled="!claveValida || usuarioStore.isLoading"
          @click="onConfirmarResetClave"
        >
          <span v-if="usuarioStore.isLoading" class="spinner-border spinner-border-sm me-1" role="status"></span>
          Restablecer Contraseña
        </button>
      </div>
    </BsModal>

    <!-- MODAL 3: CONFIRMACIÓN DE BAJA LÓGICA DE CUENTA DE USUARIO                 -->
    <BsModal :model-value="modalEliminarAbierto && usuarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
      <div class="p-3 rounded-circle bg-danger bg-opacity-10 text-danger d-inline-flex mx-auto mb-3">
        <Trash2Icon :size="32" animate />
      </div>
      <h5 class="fw-bold mb-1 text-body">¿Aplicar baja lógica a la cuenta?</h5>
      <p class="text-secondary small mb-4">
        La cuenta <strong class="font-monospace">{{ usuarioSeleccionado.nombre_usuario }}</strong> ({{ nombreFuncionarioVinculado(usuarioSeleccionado) }}) pasará a estado <strong>Inactivo</strong> y perderá acceso al sistema, preservando su historial. El funcionario permanecerá en nómina.
      </p>
      <div class="d-flex gap-2 justify-content-center">
        <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
          Cancelar
        </button>
        <button
          class="btn btn-sm btn-danger rounded-pill px-3 fw-bold"
          :disabled="usuarioStore.isLoading"
          @click="onConfirmarEliminarUsuario"
        >
          Confirmar Baja
        </button>
      </div>
    </BsModal>

    <!-- MODAL 4: CONFIRMACIÓN DE REACTIVACIÓN DE CUENTA                           -->
    <BsModal :model-value="modalReactivarAbierto && usuarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
      <div class="p-3 rounded-circle bg-success bg-opacity-10 text-success d-inline-flex mx-auto mb-3">
        <RefreshCwIcon :size="32" animate />
      </div>
      <h5 class="fw-bold mb-1 text-body">¿Reactivar cuenta de usuario?</h5>
      <p class="text-secondary small mb-4">
        La cuenta <strong class="font-monospace">{{ usuarioSeleccionado.nombre_usuario }}</strong> ({{ nombreFuncionarioVinculado(usuarioSeleccionado) }}) volverá a estado <strong>Activo</strong> y podrá ingresar nuevamente al sistema.
      </p>
      <div class="d-flex gap-2 justify-content-center">
        <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
          Cancelar
        </button>
        <button
          class="btn btn-sm btn-success rounded-pill px-3 fw-bold"
          :disabled="usuarioStore.isLoading"
          @click="onConfirmarReactivarUsuario"
        >
          Confirmar Reactivación
        </button>
      </div>
    </BsModal>
  </div>
</template>
