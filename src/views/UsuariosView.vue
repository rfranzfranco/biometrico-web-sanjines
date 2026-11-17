<script setup>
import BsModal from '../components/BsModal.vue'
import { useToast } from '../composables/useToast'
import { ref, computed, onMounted } from 'vue'
import { Rol } from '../models/Rol'
import { useUsuarioStore } from '../stores/usuarioStore'
import { usePersonalStore } from '../stores/personalStore'
import { useAuthStore } from '../stores/authStore'
import {
  AnimateIcon,
  KeyRoundIcon,
  PencilIcon,
  SearchIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCogIcon,
  UserIcon,
  UserPlusIcon,
} from '../components/animate-ui/icons'

const usuarioStore = useUsuarioStore()
const personalStore = usePersonalStore()
const authStore = useAuthStore()
const esModoLectura = computed(() => authStore.isDirectora)

const modalCrearAbierto = ref(false)
const modalEditarAbierto = ref(false)
const modalResetClaveAbierto = ref(false)
const modalEstadoAbierto = ref(false)
const modalEliminarAbierto = ref(false)

const usuarioSeleccionado = ref(null)
const nuevaClaveInput = ref('')
const confirmarClaveInput = ref('')
const errorValidacion = ref('')


const { mostrarToast } = useToast()

// Formularios
const formCrear = ref({
  id_personal: '',
  nombre_usuario: '',
  id_rol: 4,
  clave: 'admin123',
  estado: 'Activo',
})

const formEditar = ref({
  id_usuario: null,
  nombre_usuario: '',
  id_rol: 4,
  estado: 'Activo',
})

// Funcionarios sin cuenta asignada (relación 1:1)
const personalDisponible = computed(() => {
  const idsConCuenta = new Set(usuarioStore.usuariosList.map((u) => u.id_personal))
  return personalStore.personalList.filter((p) => !idsConCuenta.has(p.id_personal))
})

const claveValida = computed(() => {
  return (
    nuevaClaveInput.value.length >= 6 &&
    confirmarClaveInput.value.length >= 6 &&
    nuevaClaveInput.value === confirmarClaveInput.value
  )
})

onMounted(async () => {
  await usuarioStore.cargarUsuarios()
  await personalStore.cargarPersonal()
})

function cerrarModales() {
  modalCrearAbierto.value = false
  modalEditarAbierto.value = false
  modalResetClaveAbierto.value = false
  modalEstadoAbierto.value = false
  modalEliminarAbierto.value = false
  usuarioSeleccionado.value = null
  errorValidacion.value = ''
  nuevaClaveInput.value = ''
  confirmarClaveInput.value = ''
}

function nombreFuncionarioVinculado(u) {
  return u?.personal?.nombreCompleto || (u?.nombres ? u.nombreCompleto : 'Funcionario dado de baja')
}

function abrirCrearUsuario() {
  if (esModoLectura.value) return
  errorValidacion.value = ''
  const idPersonalInicial = personalDisponible.value[0]?.id_personal || ''
  formCrear.value = {
    id_personal: idPersonalInicial,
    nombre_usuario: '',
    id_rol: 4,
    clave: 'admin123',
    estado: 'Activo',
  }
  if (idPersonalInicial) {
    onPersonalSeleccionado(idPersonalInicial)
  }
  modalCrearAbierto.value = true
}

function onPersonalSeleccionado(id) {
  const p = personalStore.personalList.find((x) => x.id_personal === Number(id))
  if (p) {
    const primerNombre = p.nombres.split(' ')[0].toLowerCase()
    const primerApellido = p.apellido_paterno.toLowerCase()
    formCrear.value.nombre_usuario = `${primerNombre}.${primerApellido}`
    formCrear.value.id_rol = Rol.inferirIdRolPorCargo(p.id_cargo)
  }
}

async function onGuardarCrear() {
  if (!formCrear.value.id_personal) {
    errorValidacion.value = 'Debe seleccionar un funcionario escolar para vincular la cuenta.'
    return
  }
  if (!formCrear.value.nombre_usuario.trim() || formCrear.value.nombre_usuario.length < 3) {
    errorValidacion.value = 'El nombre de usuario debe tener al menos 3 caracteres.'
    return
  }
  if (!formCrear.value.clave || formCrear.value.clave.length < 6) {
    errorValidacion.value = 'La contraseña temporal debe tener al menos 6 caracteres.'
    return
  }

  const res = await usuarioStore.guardarUsuario(formCrear.value)
  if (res.success) {
    mostrarToast('¡Cuenta de usuario creada exitosamente!')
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
  const res = await usuarioStore.guardarUsuario(formEditar.value)
  if (res.success) {
    mostrarToast('Cuenta de usuario actualizada.')
    cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Error al actualizar.'
  }
}

function abrirResetClave(u) {
  if (esModoLectura.value) return
  usuarioSeleccionado.value = u
  nuevaClaveInput.value = ''
  confirmarClaveInput.value = ''
  errorValidacion.value = ''
  modalResetClaveAbierto.value = true
}

async function onConfirmarResetClave() {
  if (!claveValida.value) {
    errorValidacion.value = 'Las contraseñas deben coincidir y tener al menos 6 caracteres.'
    return
  }

  const res = await usuarioStore.resetearClave(
    usuarioSeleccionado.value.id_usuario,
    nuevaClaveInput.value,
  )
  if (res.success) {
    mostrarToast('Contraseña restablecida satisfactoriamente.')
    cerrarModales()
  } else {
    errorValidacion.value = res.error || 'Error al restablecer contraseña.'
  }
}

function alternarEstadoUsuario(u) {
  if (esModoLectura.value) return
  if (authStore.currentUser?.id_usuario === u.id_usuario) {
    mostrarToast('No puede suspender su propia cuenta en sesión.', 'error')
    return
  }
  usuarioSeleccionado.value = u
  modalEstadoAbierto.value = true
}

async function onConfirmarCambioEstado() {
  if (!usuarioSeleccionado.value) return
  const nuevoEstado = usuarioSeleccionado.value.estaActivo() ? 'Suspendido' : 'Activo'
  const res = await usuarioStore.cambiarEstado(usuarioSeleccionado.value.id_usuario, nuevoEstado)
  if (res.success) {
    mostrarToast(`La cuenta ahora está: ${nuevoEstado}.`)
    cerrarModales()
  } else {
    mostrarToast(res.error || 'Error al modificar estado.', 'error')
  }
}

function confirmarEliminarUsuario(u) {
  if (esModoLectura.value) return
  if (Number(authStore.currentUser?.id_usuario) === Number(u.id_usuario)) {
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
    mostrarToast('Cuenta de usuario dada de baja del sistema.')
    cerrarModales()
  } else {
    mostrarToast(res.error || 'Error al dar de baja la cuenta.', 'error')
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
              <span class="badge bg-primary text-uppercase fw-bold" style="font-size: 0.68rem">Reportes y Ajustes</span>
              <span class="badge bg-body-tertiary text-body border fw-semibold" style="font-size: 0.68rem">Seguridad RBAC</span>
            </div>
            <h1 class="h4 fw-extrabold tracking-tight mb-1 text-body">
              Gestión de Usuarios
            </h1>
            <p class="text-secondary small mb-0">
              U.E. José Ignacio de Sanjinés 1 • Asignación estricta 1:1, credenciales criptográficas y permisos.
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

    <!-- KPIs Rápidos -->
    <div class="row g-3">
      <div class="col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Cuentas Registradas</div>
          <div class="fs-4 fw-bold text-primary">{{ usuarioStore.totalUsuarios }}</div>
          <small class="text-secondary">Con acceso al sistema web</small>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Cuentas Activas</div>
          <div class="fs-4 fw-bold text-success">{{ usuarioStore.totalActivos }}</div>
          <small class="text-secondary">Operación habilitada</small>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card border shadow-xs rounded-4 p-3 bg-body h-100">
          <div class="text-secondary text-uppercase fw-semibold" style="font-size: 0.72rem">Cuentas Suspendidas</div>
          <div class="fs-4 fw-bold text-danger">{{ usuarioStore.totalSuspendidos }}</div>
          <small class="text-secondary">Acceso denegado</small>
        </div>
      </div>
    </div>

    <!-- 1. BARRA DE BÚSQUEDA Y FILTROS                                            -->
    <div class="card border shadow-xs rounded-4 p-3 bg-body">
      <div class="row g-2 align-items-center">
        <div class="col-md-6">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary text-secondary">
              <SearchIcon :size="14" />
            </span>
            <input
              v-model="usuarioStore.filtroTexto"
              type="text"
              class="form-control"
              placeholder="Buscar por nombre de usuario, funcionario o CI..."
            />
          </div>
        </div>

        <div class="col-sm-6 col-md-3">
          <select v-model="usuarioStore.filtroRol" class="form-select form-select-sm">
            <option value="Todos">Todos los roles</option>
            <option value="Directora">Directora</option>
            <option value="Secretaria">Secretaria</option>
            <option value="Administrador">Administrador</option>
            <option value="Docente">Docente</option>
          </select>
        </div>

        <div class="col-sm-6 col-md-3">
          <select v-model="usuarioStore.filtroEstado" class="form-select form-select-sm">
            <option value="Todos">Todos los estados</option>
            <option value="Activo">Activos</option>
            <option value="Suspendido">Suspendidos</option>
          </select>
        </div>
      </div>
    </div>

    <!-- 2. TABLA DE CUENTAS DE USUARIO                                            -->
    <div class="card border shadow-xs rounded-4 overflow-hidden bg-body">
      <div class="table-responsive">
        <table class="table table-institucional table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="ps-3" style="width: 28%">Nombre de Usuario</th>
              <th scope="col" style="width: 26%">Funcionario Vinculado</th>
              <th scope="col" style="width: 16%">Rol Institucional</th>
              <th scope="col" style="width: 12%">Estado</th>
              <th scope="col" class="text-end pe-3" style="width: 18%">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="usuarioStore.usuariosFiltrados.length === 0">
              <td colspan="5" class="text-center py-5 text-secondary">
                <UserCogIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
                <p class="mb-0 fw-semibold">No se encontraron cuentas con los criterios indicados.</p>
              </td>
            </tr>

            <tr
              v-for="u in usuarioStore.usuariosFiltrados"
              :key="u.id_usuario"
            >
              <!-- Usuario -->
              <td class="ps-3">
                <div class="d-flex align-items-center gap-3">
                  <div
                    class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold small flex-shrink-0"
                    :class="u.nombreRol === 'Administrador' ? 'bg-danger' : u.nombreRol === 'Directora' ? 'bg-primary' : 'bg-secondary'"
                    style="width: 34px; height: 34px"
                  >
                    <UserIcon :size="16" />
                  </div>
                  <div>
                    <span class="d-block font-monospace fw-bold small text-body">{{ u.nombre_usuario }}</span>
                    <small class="text-secondary" style="font-size: 0.72rem">Último acceso: {{ u.ultimo_acceso || 'Hoy' }}</small>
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
                <button
                  v-if="!esModoLectura"
                  class="btn btn-xs rounded-pill border"
                  :class="u.estaActivo() ? 'btn-outline-success' : 'btn-outline-danger'"
                  @click="alternarEstadoUsuario(u)"
                  title="Clic para cambiar estado activo / suspendido"
                >
                  {{ u.estado }}
                </button>
                <span
                  v-else
                  class="badge rounded-pill border"
                  :class="u.estaActivo() ? 'bg-success-subtle text-success-emphasis border-success-subtle' : 'bg-danger-subtle text-danger-emphasis border-danger-subtle'"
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
                      @click="abrirResetClave(u)"
                      title="Restablecer contraseña"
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
                  <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      class="btn btn-outline-danger"
                      @click="confirmarEliminarUsuario(u)"
                      title="Dar de baja cuenta"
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
    </div>

    <!-- MODAL 1: CREAR CUENTA DE USUARIO                                          -->
    <BsModal :model-value="modalCrearAbierto" @update:model-value="cerrarModales()" content-class="rounded-4 border-0 shadow-lg">
          <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
            <h5 class="modal-title fw-bold text-body">Crear Cuenta de Usuario Institucional</h5>
            <button type="button" class="btn-close" @click="cerrarModales"></button>
          </div>

          <div class="modal-body p-4">
            <div v-if="errorValidacion" class="alert alert-danger py-2 small mb-3">
              {{ errorValidacion }}
            </div>

            <form @submit.prevent="onGuardarCrear">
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
                      {{ p.nombreCompleto }} ({{ p.nombreCargo }})
                    </option>
                  </select>
                </div>

                <!-- Username -->
                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Nombre de Usuario *</label>
                  <input
                    v-model="formCrear.nombre_usuario"
                    type="text"
                    class="form-control form-control-sm font-monospace"
                    placeholder="ej. juan.perez"
                    required
                  />
                </div>

                <!-- Rol -->
                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Rol de Seguridad *</label>
                  <select v-model="formCrear.id_rol" class="form-select form-select-sm">
                    <option :value="1">Directora</option>
                    <option :value="2">Secretaria</option>
                    <option :value="3">Administrador</option>
                    <option :value="4">Docente</option>
                  </select>
                </div>

                <!-- Clave temporal -->
                <div class="col-12">
                  <label class="form-label small fw-bold text-secondary">Contraseña Temporal *</label>
                  <input
                    v-model="formCrear.clave"
                    type="password"
                    class="form-control form-control-sm font-monospace"
                    required
                  />
                  <small class="text-secondary" style="font-size: 0.72rem">Predeterminada: admin123 (mínimo 6 caracteres)</small>
                </div>
              </div>
            </form>
          </div>

          <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
              Cancelar
            </button>
            <button type="button" class="btn btn-sm btn-primary rounded-pill px-4 fw-bold" @click="onGuardarCrear">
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

                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Nombre de Usuario *</label>
                  <input
                    v-model="formEditar.nombre_usuario"
                    type="text"
                    class="form-control form-control-sm font-monospace"
                    required
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label small fw-bold text-secondary">Rol de Seguridad *</label>
                  <select v-model="formEditar.id_rol" class="form-select form-select-sm">
                    <option :value="1">Directora</option>
                    <option :value="2">Secretaria</option>
                    <option :value="3">Administrador</option>
                    <option :value="4">Docente</option>
                  </select>
                </div>
              </div>
            </form>
          </div>

          <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
              Cancelar
            </button>
            <button type="button" class="btn btn-sm btn-primary rounded-pill px-4 fw-bold" @click="onGuardarEditar">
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
              Usuario: <strong class="text-body font-monospace">{{ usuarioSeleccionado.nombre_usuario }}</strong> ({{ nombreFuncionarioVinculado(usuarioSeleccionado) }})
            </p>

            <div class="d-flex flex-column gap-3">
              <div>
                <label class="form-label small fw-bold text-secondary">Nueva Contraseña (mínimo 6 caracteres) *</label>
                <input
                  v-model="nuevaClaveInput"
                  type="password"
                  class="form-control form-control-sm font-monospace"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label class="form-label small fw-bold text-secondary">Confirmar Contraseña *</label>
                <input
                  v-model="confirmarClaveInput"
                  type="password"
                  class="form-control form-control-sm font-monospace"
                  placeholder="••••••••"
                />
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
              :disabled="!claveValida"
              @click="onConfirmarResetClave"
            >
              Restablecer Contraseña
            </button>
          </div>
        </BsModal>

    <!-- MODAL 3: CAMBIAR ESTADO ACTIVO / SUSPENDIDO                               -->
    <BsModal :model-value="modalEstadoAbierto && usuarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
          <div
            class="p-3 rounded-circle d-inline-flex mx-auto mb-3"
            :class="usuarioSeleccionado.estaActivo() ? 'bg-danger bg-opacity-10 text-danger' : 'bg-success bg-opacity-10 text-success'"
          >
            <ShieldCheckIcon :size="32" animate />
          </div>
          <h5 class="fw-bold mb-1 text-body">
            {{ usuarioSeleccionado.estaActivo() ? '¿Suspender Cuenta?' : '¿Activar Cuenta?' }}
          </h5>
          <p class="text-secondary small mb-4">
            La cuenta <strong class="font-monospace">{{ usuarioSeleccionado.nombre_usuario }}</strong> cambiará de estado operativo.
          </p>
          <div class="d-flex gap-2 justify-content-center">
            <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
              Cancelar
            </button>
            <button
              class="btn btn-sm rounded-pill px-3 fw-bold"
              :class="usuarioSeleccionado.estaActivo() ? 'btn-danger' : 'btn-success'"
              @click="onConfirmarCambioEstado"
            >
              Confirmar
            </button>
          </div>
        </BsModal>

    <!-- MODAL 4: CONFIRMACIÓN DE BAJA DE CUENTA DE USUARIO -->
    <BsModal :model-value="modalEliminarAbierto && usuarioSeleccionado" @update:model-value="cerrarModales()" size="sm" content-class="rounded-4 border-0 shadow-lg text-center p-4">
          <div class="p-3 rounded-circle bg-danger bg-opacity-10 text-danger d-inline-flex mx-auto mb-3">
            <Trash2Icon :size="32" animate />
          </div>
          <h5 class="fw-bold mb-1 text-body">¿Dar de baja cuenta de usuario?</h5>
          <p class="text-secondary small mb-4">
            Se eliminará el acceso de <strong class="font-monospace">{{ usuarioSeleccionado.nombre_usuario }}</strong> ({{ nombreFuncionarioVinculado(usuarioSeleccionado) }}). El funcionario permanecerá en nómina.
          </p>
          <div class="d-flex gap-2 justify-content-center">
            <button class="btn btn-sm btn-outline-secondary rounded-pill px-3" @click="cerrarModales">
              Cancelar
            </button>
            <button class="btn btn-sm btn-danger rounded-pill px-3 fw-bold" @click="onConfirmarEliminarUsuario">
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
</style>
