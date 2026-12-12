// Servicio dual de cuentas por correo y claves temporales con respaldo determinista en MODE === 'test'.
import { Usuario } from '../models/Usuario.js'
import { Rol } from '../models/Rol.js'
import { personalService } from './personalService.js'
import { apiClient } from '../utils/apiClient.js'
import { mockUsuarios, mockRolesMap } from '../data/mockData.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const STORAGE_KEY = 'biocheck_usuarios_data'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function esCorreoValido(valor) {
  return Boolean(valor) && valor.length <= 120 && EMAIL_REGEX.test(valor)
}

function construirEnlaceLoginLocal(correo) {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173'
  return `${origin}/login?email=${encodeURIComponent(correo)}`
}

function generarClaveTemporalLocal(longitud = 10) {
  const mayus = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const minus = 'abcdefghijkmnopqrstuvwxyz'
  const digitos = '23456789'
  const alfabeto = mayus + minus + digitos
  const rand = (max) => {
    const arr = new Uint32Array(1)
    crypto.getRandomValues(arr)
    return arr[0] % max
  }
  const chars = [mayus[rand(mayus.length)], minus[rand(minus.length)], digitos[rand(digitos.length)]]
  while (chars.length < longitud) chars.push(alfabeto[rand(alfabeto.length)])
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = rand(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

function cargarDatosTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr) && arr.length > 0) {
          return arr
        }
      }
    }
  } catch (e) {
    console.error('Error al leer usuarios de localStorage:', e)
  }
  return [...mockUsuarios]
}

function guardarDatosTest(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al persistir usuarios en localStorage:', e)
  }
}

export const usuarioService = {
  async listar(filtros = null) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get('/usuarios', { query: filtros })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((item) => new Usuario(item))
    }

    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosTest()
    const personalLista = await personalService.listar()
    const mapaPersonal = new Map(personalLista.map((p) => [Number(p.id_personal), p]))

    return datos
      .filter((item) => mapaPersonal.has(Number(item.id_personal)))
      .map((item) => {
        const personal = mapaPersonal.get(Number(item.id_personal))
        const rol =
          mockRolesMap[item.id_rol] || new Rol({ id_rol: item.id_rol, nombre_rol: 'Docente' })
        return new Usuario({
          ...item,
          personal,
          rol,
          nombres: personal?.nombres || '',
          apellidos: personal?.apellidos || '',
        })
      })
  },

  async obtenerPorId(id) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get(`/usuarios/${Number(id)}`)
      return resp?.data ? new Usuario(resp.data) : null
    }

    await new Promise((resolve) => setTimeout(resolve, 80))
    const datos = cargarDatosTest()
    const item = datos.find((u) => u.id_usuario === Number(id))
    if (!item) return null

    const personal = await personalService.obtenerPorId(item.id_personal)
    const rol = mockRolesMap[item.id_rol] || new Rol({ id_rol: item.id_rol, nombre_rol: 'Docente' })
    return new Usuario({
      ...item,
      personal,
      rol,
      nombres: personal?.nombres || '',
      apellidos: personal?.apellidos || '',
    })
  },

  async crear(nuevoUsuario) {
    if (!ES_ENTORNO_TEST) {
      const payload = {
        id_personal: Number(nuevoUsuario.id_personal),
        id_rol: Number(nuevoUsuario.id_rol),
        nombre_usuario: String(nuevoUsuario.nombre_usuario || '').trim().toLowerCase(),
        estado: String(nuevoUsuario.estado || 'Activo').trim(),
      }
      const claveOpcional = String(nuevoUsuario.clave || '').trim()
      if (claveOpcional) {
        payload.clave = claveOpcional
      }
      const resp = await apiClient.post('/usuarios', payload)
      return {
        usuario: new Usuario(resp.data),
        notificacion_correo: resp.notificacion_correo || null,
        respaldo_credenciales: resp.respaldo_credenciales || null,
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarDatosTest()

    const usernameNorm = String(nuevoUsuario.nombre_usuario || '').trim().toLowerCase()
    const idPersonalNum = Number(nuevoUsuario.id_personal)

    if (!esCorreoValido(usernameNorm)) {
      throw new Error('Debe ingresar un correo electrónico válido (máximo 120 caracteres).')
    }
    if (!idPersonalNum) {
      throw new Error('Debe seleccionar un funcionario de la lista de personal.')
    }
    if (datos.some((u) => u.nombre_usuario.toLowerCase() === usernameNorm)) {
      throw new Error(`El correo electrónico "${usernameNorm}" ya está registrado en el sistema.`)
    }
    if (datos.some((u) => Number(u.id_personal) === idPersonalNum)) {
      throw new Error('El funcionario seleccionado ya tiene una cuenta de usuario asignada.')
    }

    const personal = await personalService.obtenerPorId(idPersonalNum)
    if (personal?.esBajaLogica()) {
      throw new Error(
        'No se puede crear una cuenta para un funcionario que se encuentra en Baja Lógica.',
      )
    }

    const maxId = datos.reduce((max, u) => Math.max(max, u.id_usuario || 0), 0)
    const claveInicial = String(nuevoUsuario.clave || '').trim() || generarClaveTemporalLocal()
    const nuevo = {
      id_usuario: maxId + 1,
      id_personal: idPersonalNum,
      id_rol: Number(nuevoUsuario.id_rol || 4),
      nombre_usuario: usernameNorm,
      clave: claveInicial,
      estado: String(nuevoUsuario.estado || 'Activo'),
      debe_cambiar_contrasena: true,
      ultimo_acceso: 'Sin registro previo',
    }

    datos.push(nuevo)
    guardarDatosTest(datos)

    const rol = mockRolesMap[nuevo.id_rol] || new Rol({ id_rol: nuevo.id_rol, nombre_rol: 'Docente' })
    const enlaceLogin = construirEnlaceLoginLocal(usernameNorm)
    return {
      usuario: new Usuario({
        ...nuevo,
        personal,
        rol,
        nombres: personal?.nombres || '',
        apellidos: personal?.apellidos || '',
      }),
      notificacion_correo: {
        enviado: false,
        motivo: 'NOT_CONFIGURED',
        detalle:
          'Comparta estas credenciales con el funcionario para su ingreso al sistema. Por seguridad, esta información se muestra una sola vez.',
        enlace_login: enlaceLogin,
      },
      respaldo_credenciales: {
        correo: usernameNorm,
        clave_temporal: claveInicial,
        enlace_login: enlaceLogin,
      },
    }
  },

  async actualizar(id, datosActualizados) {
    if (!ES_ENTORNO_TEST) {
      const payload = {
        nombre_usuario:
          datosActualizados.nombre_usuario !== undefined
            ? String(datosActualizados.nombre_usuario).trim().toLowerCase()
            : undefined,
        id_rol:
          datosActualizados.id_rol !== undefined ? Number(datosActualizados.id_rol) : undefined,
        estado:
          datosActualizados.estado !== undefined
            ? String(datosActualizados.estado).trim()
            : undefined,
      }
      const resp = await apiClient.put(`/usuarios/${Number(id)}`, payload)
      return new Usuario(resp.data)
    }

    await new Promise((resolve) => setTimeout(resolve, 180))
    const datos = cargarDatosTest()
    const index = datos.findIndex((u) => u.id_usuario === Number(id))

    if (index === -1) {
      throw new Error('No se encontró la cuenta de usuario a actualizar.')
    }

    const usernameNorm = String(datosActualizados.nombre_usuario || '').trim().toLowerCase()
    if (usernameNorm && !esCorreoValido(usernameNorm)) {
      throw new Error('Debe ingresar un correo electrónico válido (máximo 120 caracteres).')
    }
    if (
      usernameNorm &&
      datos.some(
        (u) => u.id_usuario !== Number(id) && u.nombre_usuario.toLowerCase() === usernameNorm,
      )
    ) {
      throw new Error(
        `El correo electrónico "${usernameNorm}" ya se encuentra utilizado por otra cuenta.`,
      )
    }

    const actualizado = {
      ...datos[index],
      ...datosActualizados,
      id_usuario: Number(id),
      nombre_usuario: usernameNorm || datos[index].nombre_usuario,
    }

    const personal = await personalService.obtenerPorId(actualizado.id_personal)
    if (actualizado.estado === 'Activo' && personal?.esBajaLogica()) {
      throw new Error(
        'No se puede activar la cuenta porque el funcionario vinculado está en Baja Lógica.',
      )
    }

    datos[index] = actualizado
    guardarDatosTest(datos)

    const rol =
      mockRolesMap[actualizado.id_rol] ||
      new Rol({ id_rol: actualizado.id_rol, nombre_rol: 'Docente' })
    return new Usuario({
      ...actualizado,
      personal,
      rol,
      nombres: personal?.nombres || '',
      apellidos: personal?.apellidos || '',
    })
  },

  async resetearClave(id, nuevaClave = '') {
    const claveLimpia = String(nuevaClave || '').trim()
    if (claveLimpia && claveLimpia.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres.')
    }

    if (!ES_ENTORNO_TEST) {
      const payload = claveLimpia ? { nueva_clave: claveLimpia } : {}
      const resp = await apiClient.patch(`/usuarios/${Number(id)}/password`, payload)
      return {
        ok: true,
        notificacion_correo: resp?.notificacion_correo || null,
        respaldo_credenciales: resp?.respaldo_credenciales || null,
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarDatosTest()
    const index = datos.findIndex((u) => u.id_usuario === Number(id))

    if (index === -1) {
      throw new Error('No se encontró el usuario para restablecer la contraseña.')
    }

    const claveFinal = claveLimpia || generarClaveTemporalLocal()
    datos[index].clave = claveFinal
    datos[index].debe_cambiar_contrasena = true
    guardarDatosTest(datos)
    const enlaceLogin = construirEnlaceLoginLocal(datos[index].nombre_usuario)
    return {
      ok: true,
      notificacion_correo: {
        enviado: false,
        motivo: 'NOT_CONFIGURED',
        detalle:
          'Comparta estas credenciales con el funcionario para su ingreso al sistema. Por seguridad, esta información se muestra una sola vez.',
        enlace_login: enlaceLogin,
      },
      respaldo_credenciales: {
        correo: datos[index].nombre_usuario,
        clave_temporal: claveFinal,
        enlace_login: enlaceLogin,
      },
    }
  },

  async cambiarEstado(id, nuevoEstado) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.patch(`/usuarios/${Number(id)}/estado`, {
        estado: nuevoEstado,
      })
      return new Usuario(resp.data)
    }
    return this.actualizar(id, { estado: nuevoEstado })
  },

  async eliminar(id, idUsuarioEnSesion) {
    if (idUsuarioEnSesion !== undefined && Number(id) === Number(idUsuarioEnSesion)) {
      throw new Error('No puede dar de baja su propia cuenta de usuario en sesión activa.')
    }

    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.delete(`/usuarios/${Number(id)}`)
      return {
        success: true,
        modo: resp?.modo || 'baja_logica',
        usuario: resp?.data ? new Usuario(resp.data) : null,
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 180))
    const datos = cargarDatosTest()
    const index = datos.findIndex((u) => Number(u.id_usuario) === Number(id))

    if (index === -1) {
      throw new Error('No se encontró la cuenta de usuario para dar de baja.')
    }

    if (String(datos[index].estado || '').toLowerCase() === 'inactivo') {
      throw new Error('La cuenta de usuario ya se encuentra en estado Inactivo (baja lógica).')
    }

    // Baja estrictamente lógica (nunca borrado físico)
    datos[index] = {
      ...datos[index],
      estado: 'Inactivo',
    }
    guardarDatosTest(datos)

    const personal = await personalService.obtenerPorId(datos[index].id_personal)
    const rol =
      mockRolesMap[datos[index].id_rol] ||
      new Rol({ id_rol: datos[index].id_rol, nombre_rol: 'Docente' })
    return {
      success: true,
      modo: 'baja_logica',
      usuario: new Usuario({
        ...datos[index],
        personal,
        rol,
        nombres: personal?.nombres || '',
        apellidos: personal?.apellidos || '',
      }),
    }
  },
}
