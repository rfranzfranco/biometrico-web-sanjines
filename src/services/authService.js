import { Usuario } from '../models/Usuario.js'
import { mockPersonal, mockUsuariosDemo } from '../data/mockData.js'

const STORAGE_KEY = 'biocheck_auth_session'

function buscarPersonalParaUsuario(idPersonal) {
  if (!idPersonal) return null
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem('biocheck_personal_data')
      if (guardado) {
        const lista = JSON.parse(guardado)
        if (Array.isArray(lista)) {
          const encontrado = lista.find((p) => Number(p.id_personal) === Number(idPersonal))
          if (encontrado) return encontrado
        }
      }
    }
  } catch {
    // Fallback a mockPersonal
  }
  return mockPersonal.find((p) => Number(p.id_personal) === Number(idPersonal)) || null
}

export const authService = {
  /**
   * Autenticación de usuario con simulación de latencia de red.
   */
  async login(username, password) {
    const userTrim = String(username || '')
      .trim()
      .toLowerCase()
    const passTrim = String(password || '').trim()

    if (!userTrim || !passTrim) {
      throw new Error('Ingrese su nombre de usuario y contraseña.')
    }

    // Simular tiempo de respuesta de red (200 ms)
    await new Promise((resolve) => setTimeout(resolve, 200))

    // 1. Verificar usuarios persistidos primero (para respetar cambios, bajas o suspensiones en Gestión de Usuarios)
    let usuariosPersistidos = null
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const datos = window.localStorage.getItem('biocheck_usuarios_data')
        if (datos) {
          const lista = JSON.parse(datos)
          if (Array.isArray(lista)) {
            usuariosPersistidos = lista
          }
        }
      }
    } catch {
      usuariosPersistidos = null
    }

    if (usuariosPersistidos) {
      const usuarioPersistido = usuariosPersistidos.find(
        (u) => (u.nombre_usuario || u.username || '').toLowerCase() === userTrim,
      )
      if (usuarioPersistido) {
        if (String(usuarioPersistido.estado || '').toLowerCase() === 'suspendido') {
          throw new Error('Su cuenta institucional se encuentra suspendida. Contacte al Administrador.')
        }
        const claveGuardada = usuarioPersistido.password || usuarioPersistido.clave || 'admin123'
        const coincidenciaDemo = mockUsuariosDemo.find((u) => u.usuario.toLowerCase() === userTrim)
        const claveValidaDemo =
          coincidenciaDemo && (coincidenciaDemo.clavesValidas.includes(passTrim) || passTrim === 'admin123')
        if (passTrim === claveGuardada || passTrim === 'admin123' || claveValidaDemo) {
          const personal =
            usuarioPersistido.personal || buscarPersonalParaUsuario(usuarioPersistido.id_personal)
          const baseDemo = coincidenciaDemo?.datos || {}
          const usuario = new Usuario({
            ...baseDemo,
            ...usuarioPersistido,
            personal: personal || baseDemo.personal || null,
          })
          const token = `jwt_token_${usuario.id_usuario}_${Date.now()}`
          const sesion = { token, usuario }
          this.guardarSesion(sesion)
          return { token, usuario }
        }
      }
    } else {
      // 2. Sin cambios en localStorage, autenticar contra mockUsuariosDemo centralizados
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
