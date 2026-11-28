import { Usuario } from '../models/Usuario.js'
import { apiClient } from '../utils/apiClient.js'

const STORAGE_KEY = 'biocheck_auth_session'

export const authService = {
  /**
   * Autenticación real contra POST /api/auth/login (Node.js + Express + MySQL).
   */
  async login(username, password) {
    const userTrim = String(username || '').trim()
    const passTrim = String(password || '').trim()

    if (!userTrim || !passTrim) {
      throw new Error('Ingrese su nombre de usuario y contraseña.')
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

  guardarSesion(sesion) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion))
      }
    } catch (err) {
      console.error('Error al persistir sesión en localStorage:', err)
    }
  },

  getSesionActual() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null
      const data = window.localStorage.getItem(STORAGE_KEY)
      if (!data) return null
      const parsed = JSON.parse(data)
      if (parsed?.usuario && parsed?.token) {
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
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    } catch (err) {
      console.error('Error al remover sesión:', err)
    }

    // Notificar cierre de sesión para auditoría en segundo plano si existe token JWT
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
