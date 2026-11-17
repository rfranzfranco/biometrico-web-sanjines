import { Usuario } from '../models/Usuario.js'
import { Rol } from '../models/Rol.js'
import { personalService } from './personalService.js'
import { mockUsuarios, mockRolesMap } from '../data/mockData.js'

const STORAGE_KEY = 'biocheck_usuarios_data'

function cargarDatosPersistidos() {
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

function guardarDatos(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al persistir usuarios en localStorage:', e)
  }
}

export const usuarioService = {
  async listar() {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosPersistidos()
    const personalLista = await personalService.listar()
    const mapaPersonal = new Map(personalLista.map((p) => [Number(p.id_personal), p]))

    // Mantener integridad referencial 1:1 purgando cuentas huérfanas tras bajas en personal
    const datosVigentes = datos.filter((item) => mapaPersonal.has(Number(item.id_personal)))
    if (datosVigentes.length !== datos.length) {
      guardarDatos(datosVigentes)
    }

    return datosVigentes.map((item) => {
      const personal = mapaPersonal.get(Number(item.id_personal))
      const rol = mockRolesMap[item.id_rol] || new Rol({ id_rol: item.id_rol, nombre_rol: 'Docente' })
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
    await new Promise((resolve) => setTimeout(resolve, 80))
    const datos = cargarDatosPersistidos()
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
    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarDatosPersistidos()

    const usernameNorm = String(nuevoUsuario.nombre_usuario || '').trim().toLowerCase()
    const idPersonalNum = Number(nuevoUsuario.id_personal)

    if (!usernameNorm) {
      throw new Error('Debe especificar un nombre de usuario institucional.')
    }

    if (!idPersonalNum) {
      throw new Error('Debe seleccionar un funcionario de la lista de personal.')
    }

    // Validar unicidad de nombre de usuario
    if (datos.some((u) => u.nombre_usuario.toLowerCase() === usernameNorm)) {
      throw new Error(`El nombre de usuario "${usernameNorm}" ya está registrado en el sistema.`)
    }

    // Validar relación 1:1: un funcionario no puede tener más de una cuenta
    if (datos.some((u) => u.id_personal === idPersonalNum)) {
      throw new Error('El funcionario seleccionado ya tiene una cuenta de usuario asignada.')
    }

    const maxId = datos.reduce((max, u) => Math.max(max, u.id_usuario || 0), 0)
    const claveInicial = String(nuevoUsuario.clave || 'admin123').trim()
    const nuevo = {
      id_usuario: maxId + 1,
      id_personal: idPersonalNum,
      id_rol: Number(nuevoUsuario.id_rol || 4),
      nombre_usuario: usernameNorm,
      clave: claveInicial,
      estado: String(nuevoUsuario.estado || 'Activo'),
      ultimo_acceso: 'Creado recientemente',
    }

    datos.push(nuevo)
    guardarDatos(datos)

    const personal = await personalService.obtenerPorId(nuevo.id_personal)
    const rol = mockRolesMap[nuevo.id_rol] || new Rol({ id_rol: nuevo.id_rol, nombre_rol: 'Docente' })
    return new Usuario({
      ...nuevo,
      personal,
      rol,
      nombres: personal?.nombres || '',
      apellidos: personal?.apellidos || '',
    })
  },

  async actualizar(id, datosActualizados) {
    await new Promise((resolve) => setTimeout(resolve, 180))
    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((u) => u.id_usuario === Number(id))

    if (index === -1) {
      throw new Error('No se encontró la cuenta de usuario a actualizar.')
    }

    const usernameNorm = String(datosActualizados.nombre_usuario || '').trim().toLowerCase()

    if (usernameNorm && datos.some((u) => u.id_usuario !== Number(id) && u.nombre_usuario.toLowerCase() === usernameNorm)) {
      throw new Error(`El nombre de usuario "${usernameNorm}" ya se encuentra utilizado por otra cuenta.`)
    }

    const actualizado = {
      ...datos[index],
      ...datosActualizados,
      id_usuario: Number(id),
      nombre_usuario: usernameNorm || datos[index].nombre_usuario,
    }

    datos[index] = actualizado
    guardarDatos(datos)

    const personal = await personalService.obtenerPorId(actualizado.id_personal)
    const rol = mockRolesMap[actualizado.id_rol] || new Rol({ id_rol: actualizado.id_rol, nombre_rol: 'Docente' })
    return new Usuario({
      ...actualizado,
      personal,
      rol,
      nombres: personal?.nombres || '',
      apellidos: personal?.apellidos || '',
    })
  },

  async resetearClave(id, nuevaClave) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((u) => u.id_usuario === Number(id))

    if (index === -1) {
      throw new Error('No se encontró el usuario para restablecer la contraseña.')
    }

    const claveLimpia = String(nuevaClave || '').trim()
    if (claveLimpia.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres.')
    }

    datos[index].clave = claveLimpia
    datos[index].ultimo_acceso = 'Contraseña restablecida recientemente'
    guardarDatos(datos)
    return true
  },

  async cambiarEstado(id, nuevoEstado) {
    return this.actualizar(id, { estado: nuevoEstado })
  },

  async eliminar(id, idUsuarioEnSesion) {
    await new Promise((resolve) => setTimeout(resolve, 180))
    if (Number(id) === Number(idUsuarioEnSesion)) {
      throw new Error('No puede dar de baja su propia cuenta de usuario en sesión activa.')
    }

    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((u) => Number(u.id_usuario) === Number(id))

    if (index === -1) {
      throw new Error('No se encontró la cuenta de usuario para dar de baja.')
    }

    datos.splice(index, 1)
    guardarDatos(datos)
    return true
  },
}
