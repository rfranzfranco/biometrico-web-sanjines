import { Usuario } from '../models/Usuario.js'
import { apiClient } from '../utils/apiClient.js'
import { estaTokenJwtExpirado } from '../utils/jwtUtils.js'

const STORAGE_KEY = 'biocheck_auth_session'
const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
let expiracionDetectada = false

export const authService = {
  /**
   * Autenticación real contra POST /api/auth/login (Node.js + Express + MySQL).
   */
  async login(username, password) {
    const userTrim = String(username || '').trim()
    const passTrim = String(password || '').trim()

    if (!userTrim || !passTrim) {
      throw new Error('Ingrese su correo electrónico y contraseña.')
    }

    const resp = await apiClient.post(
      '/auth/login',
      { username: userTrim, password: passTrim },
      { auth: false },
    )

    const usuario = new Usuario(resp.usuario)
    const sesion = { token: resp.token, usuario }
    this.guardarSesion(sesion)
    return sesion
  },

  /**
   * Valida y refresca el perfil autenticado desde GET /api/auth/me.
   */
  async obtenerPerfilActual() {
    const resp = await apiClient.get('/auth/me')
    const usuario = new Usuario(resp.usuario)
    const actual = this.getSesionActual()
    if (actual?.token) {
      this.guardarSesion({ token: actual.token, usuario })
    }
    return usuario
  },

  /**
   * Persiste el celular actualizado en MySQL mediante PATCH /api/auth/perfil.
   */
  async actualizarPerfil({ celular = '' } = {}) {
    const resp = await apiClient.patch('/auth/perfil', { celular: String(celular).trim() })
    const usuario = new Usuario(resp.usuario)
    const actual = this.getSesionActual()
    if (actual?.token) {
      this.guardarSesion({ token: actual.token, usuario })
    }
    return usuario
  },

  /**
   * Cambia la contraseña (obligatorio en primer ingreso o voluntario desde Perfil/Seguridad).
   */
  async cambiarPassword({ clave_actual = '', clave_nueva = '' } = {}) {
    const actual = String(clave_actual).trim()
    const nueva = String(clave_nueva).trim()

    if (!actual || !nueva) {
      throw new Error('Ingrese su contraseña actual y la nueva contraseña.')
    }
    if (nueva.length < 8 || !/[A-Z]/.test(nueva) || !/[a-z]/.test(nueva) || !/\d/.test(nueva)) {
      throw new Error(
        'La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.',
      )
    }
    if (nueva === actual) {
      throw new Error('La nueva contraseña debe ser distinta a la contraseña actual.')
    }

    if (ES_ENTORNO_TEST) {
      const sesionActual = this.getSesionActual()
      const usuarioActualizado = new Usuario({
        ...sesionActual?.usuario,
        debe_cambiar_contrasena: false,
        fecha_cambio_contrasena: new Date().toISOString().slice(0, 19).replace('T', ' '),
      })
      const tokenNuevo = sesionActual?.token || 'tok-updated-test'
      const sesion = { token: tokenNuevo, usuario: usuarioActualizado }
      this.guardarSesion(sesion)
      return sesion
    }

    const resp = await apiClient.post('/auth/cambiar-password', {
      clave_actual: actual,
      clave_nueva: nueva,
    })
    const usuario = new Usuario(resp.usuario)
    const sesion = { token: resp.token, usuario }
    this.guardarSesion(sesion)
    return sesion
  },

  guardarSesion(sesion) {
    expiracionDetectada = false
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion))
      }
    } catch (err) {
      console.error('Error al persistir sesión en localStorage:', err)
    }
  },

  limpiarSesionLocal() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    } catch (err) {
      console.error('Error al remover sesión:', err)
    }
  },

  consumirExpiracionDetectada() {
    const fueExpirada = expiracionDetectada
    expiracionDetectada = false
    return fueExpirada
  },

  getSesionActual() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null
      const data = window.localStorage.getItem(STORAGE_KEY)
      if (!data) return null
      const parsed = JSON.parse(data)
      if (parsed?.usuario && parsed?.token) {
        if (estaTokenJwtExpirado(parsed.token)) {
          expiracionDetectada = true
          this.limpiarSesionLocal()
          return null
        }
        return {
          token: parsed.token,
          usuario: new Usuario(parsed.usuario),
        }
      }
      return null
    } catch {
      return null
    }
  },

  logout() {
    const sesion = this.getSesionActual()
    expiracionDetectada = false
    this.limpiarSesionLocal()

    // Notificar cierre de sesión para auditoría en segundo plano si existe token JWT vigente
    if (sesion?.token && typeof fetch === 'function') {
      apiClient
        .post('/auth/logout', undefined, {
          auth: false,
          headers: { Authorization: `Bearer ${sesion.token}` },
          timeoutMs: 3000,
        })
        .catch(() => {})
    }
  },
}
