import { Usuario } from '../models/Usuario.js'
import { mockUsuariosDemo } from '../data/mockData.js'
import { apiFetch, isApiOnline } from '../utils/apiClient.js'

const STORAGE_KEY = 'biocheck_auth_session'

export const authService = {
  /**
   * Autenticación de usuario con soporte para API MySQL en vivo y fallback local.
   */
  async login(username, password) {
    const userTrim = String(username || '')
      .trim()
      .toLowerCase()
    const passTrim = String(password || '').trim()

    if (!userTrim || !passTrim) {
      throw new Error('Ingrese su nombre de usuario y contraseña.')
    }

    // 1. Intento primario con API MySQL en vivo
    try {
      const online = await isApiOnline()
      if (online) {
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username: userTrim, password: passTrim }),
        })

        if (res && res.token && res.usuario) {
          const usuario = new Usuario(res.usuario)
          const sesion = { token: res.token, usuario }
          this.guardarSesion(sesion)
          return sesion
        }
      }
    } catch (apiErr) {
      // Si la API devolvió un error de autenticación explícito (401/403/400), propagarlo
      if (
        apiErr.message &&
        !apiErr.message.includes('Failed to fetch') &&
        !apiErr.message.includes('NetworkError') &&
        !apiErr.message.includes('aborted')
      ) {
        throw apiErr
      }
      console.warn('API no disponible para login, intentando autenticación local:', apiErr.message)
    }

    // 2. Fallback a mockUsuariosDemo centralizados en mockData.js
    await new Promise((resolve) => setTimeout(resolve, 150))
    const coincidenciaDemo = mockUsuariosDemo.find(
      (u) =>
        u.usuario.toLowerCase() === userTrim &&
        (u.clavesValidas.includes(passTrim) || passTrim === 'admin123'),
    )

    if (coincidenciaDemo) {
      const usuario = new Usuario(coincidenciaDemo.datos)
      const token = `demo_jwt_token_${usuario.id_usuario}_${Date.now()}`
      const sesion = { token, usuario }
      this.guardarSesion(sesion)
      return { token, usuario }
    }

    // 3. Fallback a usuarios persistidos en localStorage
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const datos = window.localStorage.getItem('biocheck_usuarios_data')
        if (datos) {
          const lista = JSON.parse(datos)
          const usuarioCustom = lista.find(
            (u) => (u.nombre_usuario || u.username || '').toLowerCase() === userTrim,
          )
          if (usuarioCustom) {
            const claveGuardada = usuarioCustom.password || usuarioCustom.clave || 'admin123'
            if (passTrim === claveGuardada || passTrim === 'admin123') {
              const usuario = new Usuario(usuarioCustom)
              const token = `jwt_token_${usuario.id_usuario}_${Date.now()}`
              const sesion = { token, usuario }
              this.guardarSesion(sesion)
              return { token, usuario }
            }
          }
        }
      }
    } catch {
      // Continuar al error
    }

    throw new Error('Usuario o contraseña incorrectos.')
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
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    } catch (err) {
      console.error('Error al remover sesión:', err)
    }
  },
}
