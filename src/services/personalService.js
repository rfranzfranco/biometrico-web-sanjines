import { Personal } from '../models/Personal.js'
import { cargoService } from './cargoService.js'
import { huellaService } from './huellaService.js'
import {
  mockPersonal,
  mockUsuarios,
  mockHuellas,
  mockAsignaciones,
} from '../data/mockData.js'

const STORAGE_KEY = 'biocheck_personal_data'
const STORAGE_KEY_USUARIOS = 'biocheck_usuarios_data'
const STORAGE_KEY_HUELLAS = 'biocheck_huellas_data'
const STORAGE_KEY_ASIGNACIONES = 'biocheck_asignaciones_data'

function cascadearBajaEnColeccion(storageKey, semillaDefecto, idPersonalNum) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0
    const raw = window.localStorage.getItem(storageKey)
    const base = raw ? JSON.parse(raw) : [...semillaDefecto]
    if (!Array.isArray(base)) return 0
    const filtrados = base.filter((item) => Number(item.id_personal) !== idPersonalNum)
    if (filtrados.length !== base.length || raw) {
      window.localStorage.setItem(storageKey, JSON.stringify(filtrados))
    }
    return base.length - filtrados.length
  } catch (e) {
    console.error(`Error al limpiar registros vinculados en ${storageKey}:`, e)
    return 0
  }
}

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
    console.error('Error al leer datos de personal desde localStorage:', e)
  }
  return [...mockPersonal]
}

function guardarDatos(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al persistir personal en localStorage:', e)
  }
}

export const personalService = {
  async listar() {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosPersistidos()
    return datos.map((item) => {
      const cargo = cargoService.obtenerPorId(item.id_cargo)
      return new Personal({ ...item, cargo })
    })
  },

  async obtenerPorId(id) {
    await new Promise((resolve) => setTimeout(resolve, 80))
    const datos = cargarDatosPersistidos()
    const encontrado = datos.find((p) => p.id_personal === Number(id))
    if (!encontrado) return null
    const cargo = cargoService.obtenerPorId(encontrado.id_cargo)
    const huellas = await huellaService.contarHuellas(encontrado.id_personal)
    return new Personal({ ...encontrado, cargo, huellas })
  },

  async crear(nuevoPersonal) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarDatosPersistidos()

    const ciNorm = String(nuevoPersonal.ci || '').trim()
    const rdaNorm = String(nuevoPersonal.rda || '').trim()

    if (datos.some((p) => String(p.ci).trim() === ciNorm)) {
      throw new Error(`La Cédula de Identidad "${ciNorm}" ya se encuentra registrada en el sistema.`)
    }

    if (datos.some((p) => String(p.rda).trim() === rdaNorm)) {
      throw new Error(`El código RDA "${rdaNorm}" ya se encuentra registrado para otro funcionario.`)
    }

    const maxId = datos.reduce((max, p) => Math.max(max, p.id_personal || 0), 0)
    const registro = {
      ...nuevoPersonal,
      id_personal: maxId + 1,
      id_cargo: Number(nuevoPersonal.id_cargo || 2),
      servicio: '40112',
      ci: ciNorm,
      rda: rdaNorm,
      nombres: String(nuevoPersonal.nombres || '').trim(),
      apellido_paterno: String(nuevoPersonal.apellido_paterno || '').trim(),
      apellido_materno: String(nuevoPersonal.apellido_materno || '').trim(),
      celular: String(nuevoPersonal.celular || '').trim(),
      especialidad: String(nuevoPersonal.especialidad || '').trim(),
      formacion: String(nuevoPersonal.formacion || 'Maestro Normalista').trim(),
      categoria: String(nuevoPersonal.categoria || '0'),
      anos_servicio: Number(nuevoPersonal.anos_servicio || 0),
      nivel: String(nuevoPersonal.nivel || 'Primario'),
      asignatura_grado: String(nuevoPersonal.asignatura_grado || '').trim(),
      item: nuevoPersonal.item ? Number(nuevoPersonal.item) : null,
      carga_horaria: Number(nuevoPersonal.carga_horaria || 88),
      estado_laboral: String(nuevoPersonal.estado_laboral || 'Activo'),
      huellas: 0,
      tiene_huella: false,
    }

    datos.push(registro)
    guardarDatos(datos)

    const cargo = cargoService.obtenerPorId(registro.id_cargo)
    return new Personal({ ...registro, cargo })
  },

  async actualizar(id, datosActualizados) {
    await new Promise((resolve) => setTimeout(resolve, 180))
    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((p) => p.id_personal === Number(id))

    if (index === -1) {
      throw new Error('No se encontró el funcionario para actualizar.')
    }

    const ciNorm = String(datosActualizados.ci || '').trim()
    const rdaNorm = String(datosActualizados.rda || '').trim()

    if (datos.some((p) => p.id_personal !== Number(id) && String(p.ci).trim() === ciNorm)) {
      throw new Error(`La Cédula de Identidad "${ciNorm}" ya pertenece a otro funcionario.`)
    }

    if (datos.some((p) => p.id_personal !== Number(id) && String(p.rda).trim() === rdaNorm)) {
      throw new Error(`El código RDA "${rdaNorm}" ya pertenece a otro funcionario.`)
    }

    const actualizado = {
      ...datos[index],
      ...datosActualizados,
      id_personal: Number(id),
      ci: ciNorm,
      rda: rdaNorm,
    }

    datos[index] = actualizado
    guardarDatos(datos)

    const cargo = cargoService.obtenerPorId(actualizado.id_cargo)
    return new Personal({ ...actualizado, cargo })
  },

  async actualizarConteoHuellas(id, totalHuellas) {
    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((p) => p.id_personal === Number(id))
    if (index !== -1) {
      datos[index].huellas = Number(totalHuellas)
      datos[index].tiene_huella = Number(totalHuellas) > 0
      guardarDatos(datos)
    }
  },

  async cambiarEstado(id, nuevoEstado) {
    return this.actualizar(id, { estado_laboral: nuevoEstado })
  },

  async eliminar(id) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosPersistidos()
    const idNum = Number(id)
    const index = datos.findIndex((p) => Number(p.id_personal) === idNum)

    if (index === -1) {
      throw new Error('No se encontró el funcionario a eliminar.')
    }

    datos.splice(index, 1)
    guardarDatos(datos)

    // Integridad referencial en cascada: dar de baja usuario, huellas y horario vinculados
    const usuariosEliminados = cascadearBajaEnColeccion(
      STORAGE_KEY_USUARIOS,
      mockUsuarios,
      idNum,
    )
    cascadearBajaEnColeccion(STORAGE_KEY_HUELLAS, mockHuellas, idNum)
    cascadearBajaEnColeccion(STORAGE_KEY_ASIGNACIONES, mockAsignaciones, idNum)

    return {
      success: true,
      usuariosEliminados,
    }
  },
}
