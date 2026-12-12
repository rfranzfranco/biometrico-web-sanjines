// Store de sesión y RBAC: gestiona JWT en memoria/localStorage, vencimiento proactivo y cambio de clave.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authService } from '../services/authService.js'
import { estaTokenJwtExpirado, obtenerExpiracionMs } from '../utils/jwtUtils.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const MAX_TIMEOUT_MS = 2_147_000_000

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(null)
  const isLoading = ref(false)
  const errorMessage = ref('')
  let expiracionTimer = null
  let onSesionExpiradaCallback = null

  function cancelarTemporizadorExpiracion() {
    if (expiracionTimer) {
      clearTimeout(expiracionTimer)
      expiracionTimer = null
    }
  }

  function registrarCallbackExpiracion(cb) {
    onSesionExpiradaCallback = typeof cb === 'function' ? cb : null
  }

  function programarVencimiento(tokenActual) {
    cancelarTemporizadorExpiracion()
    if (ES_ENTORNO_TEST || !tokenActual) return
    const expMs = obtenerExpiracionMs(tokenActual)
    if (expMs === null) return

    const restante = expMs - Date.now() - 2000
    if (restante <= 0) {
      cerrarSesionLocal()
      onSesionExpiradaCallback?.({ reason: 'expired' })
      return
    }

    const espera = Math.min(restante, MAX_TIMEOUT_MS)
    expiracionTimer = setTimeout(() => {
      expiracionTimer = null
      if (!token.value || token.value !== tokenActual) return
      if (estaTokenJwtExpirado(token.value)) {
        cerrarSesionLocal()
        onSesionExpiradaCallback?.({ reason: 'expired' })
      } else {
        programarVencimiento(token.value)
      }
    }, espera)
  }

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const currentUser = computed(() => user.value)
  const userRole = computed(
    () =>
      user.value?.nombreRol ||
      user.value?.rol?.nombre ||
      (typeof user.value?.rol === 'string' ? user.value.rol : ''),
  )
  const userName = computed(() => user.value?.nombreCompleto || user.value?.nombre_completo || '')

  const isDirectora = computed(
    () =>
      user.value?.rol?.esDirectora?.() ??
      (userRole.value ? userRole.value === 'Directora' : user.value?.id_rol === 1),
  )
  const isSecretaria = computed(
    () =>
      user.value?.rol?.esSecretaria?.() ??
      (userRole.value ? userRole.value === 'Secretaria' : user.value?.id_rol === 2),
  )
  const isAdmin = computed(
    () =>
      user.value?.rol?.esAdministrador?.() ??
      (userRole.value ? userRole.value === 'Administrador' : user.value?.id_rol === 3),
  )
  const isDocente = computed(
    () =>
      user.value?.rol?.esDocente?.() ??
      (userRole.value ? userRole.value === 'Docente' : user.value?.id_rol === 4),
  )
  const debeCambiarContrasena = computed(() => Boolean(user.value?.debe_cambiar_contrasena))

  function clearError() {
    errorMessage.value = ''
  }

  // Limpia el estado local sin invocar POST /logout para evitar bucles 401 al vencer el token.
  function cerrarSesionLocal() {
    cancelarTemporizadorExpiracion()
    authService.limpiarSesionLocal()
    user.value = null
    token.value = null
    errorMessage.value = ''
  }

  function verificarVigenciaSesion() {
    if (!token.value || !user.value) return false
    if (estaTokenJwtExpirado(token.value)) {
      cerrarSesionLocal()
      return false
    }
    return true
  }

  function checkAuth() {
    const sesion = authService.getSesionActual()
    if (sesion) {
      user.value = sesion.usuario
      token.value = sesion.token
      programarVencimiento(sesion.token)
      return true
    }
    cancelarTemporizadorExpiracion()
    user.value = null
    token.value = null
    return false
  }

  async function login(username, password) {
    isLoading.value = true
    errorMessage.value = ''
    try {
      const resp = await authService.login(username, password)
      user.value = resp.usuario
      token.value = resp.token
      programarVencimiento(resp.token)
      return { success: true, usuario: resp.usuario }
    } catch (err) {
      errorMessage.value = err.message || 'Error al iniciar sesión'
      return { success: false, error: errorMessage.value, message: errorMessage.value }
    } finally {
      isLoading.value = false
    }
  }

  function marcarCambioContrasenaObligatorio() {
    if (!user.value) return
    user.value.debe_cambiar_contrasena = true
    if (token.value) {
      authService.guardarSesion({ token: token.value, usuario: user.value })
    }
  }

  async function cambiarPassword({ clave_actual, clave_nueva }) {
    isLoading.value = true
    errorMessage.value = ''
    try {
      const resp = await authService.cambiarPassword({ clave_actual, clave_nueva })
      user.value = resp.usuario
      token.value = resp.token
      programarVencimiento(resp.token)
      return { success: true, usuario: resp.usuario }
    } catch (err) {
      errorMessage.value = err.message || 'No se pudo actualizar la contraseña.'
      return { success: false, error: errorMessage.value }
    } finally {
      isLoading.value = false
    }
  }

  function logout() {
    cancelarTemporizadorExpiracion()
    authService.logout()
    user.value = null
    token.value = null
    errorMessage.value = ''
  }

  function actualizarPerfilSeguridad({ celular = '' } = {}) {
    if (!user.value) return false
    const limpio = String(celular).trim()
    user.value.celular = limpio
    if (user.value.personal) {
      user.value.personal.celular = limpio
    }
    if (token.value) {
      authService.guardarSesion({
        token: token.value,
        usuario: user.value,
      })
      // Persistir en MySQL cuando existe un JWT real (3 segmentos separados por punto)
      if (String(token.value).split('.').length === 3) {
        authService
          .actualizarPerfil({ celular: limpio })
          .then((usuarioActualizado) => {
            user.value = usuarioActualizado
          })
          .catch(() => {})
      }
    }
    return true
  }

  return {
    user,
    currentUser,
    token,
    isLoading,
    errorMessage,
    isAuthenticated,
    userRole,
    userName,
    isDirectora,
    isSecretaria,
    isAdmin,
    isDocente,
    debeCambiarContrasena,
    clearError,
    checkAuth,
    verificarVigenciaSesion,
    cerrarSesionLocal,
    registrarCallbackExpiracion,
    marcarCambioContrasenaObligatorio,
    cambiarPassword,
    login,
    logout,
    actualizarPerfilSeguridad,
  }
})
