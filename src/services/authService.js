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

    // 1. Buscar en mockUsuariosDemo centralizados en mockData.js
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

    // 2. Buscar en usuarios persistidos en localStorage (creados desde el módulo de usuarios)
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
              const personal =
                usuarioCustom.personal || buscarPersonalParaUsuario(usuarioCustom.id_personal)
              const usuario = new Usuario({
                ...usuarioCustom,
                personal,
              })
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
