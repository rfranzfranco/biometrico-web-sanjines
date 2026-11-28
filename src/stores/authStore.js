import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authService } from '../services/authService.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(null)
  const isLoading = ref(false)
  const errorMessage = ref('')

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

  function clearError() {
    errorMessage.value = ''
  }

  function checkAuth() {
    const sesion = authService.getSesionActual()
    if (sesion) {
      user.value = sesion.usuario
      token.value = sesion.token
      return true
    }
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
      return { success: true, usuario: resp.usuario }
    } catch (err) {
      errorMessage.value = err.message || 'Error al iniciar sesión'
      return { success: false, error: errorMessage.value, message: errorMessage.value }
    } finally {
      isLoading.value = false
    }
  }

  function logout() {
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
    clearError,
    checkAuth,
    login,
    logout,
    actualizarPerfilSeguridad,
  }
})
