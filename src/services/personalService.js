// Servicio dual de personal: consume /api/personal en ejecución real y usa respaldo determinista en MODE === 'test'.
import { Personal } from '../models/Personal.js'
import { cargoService } from './cargoService.js'
import { huellaService } from './huellaService.js'
import { apiClient } from '../utils/apiClient.js'
import {
  mockPersonal,
  mockUsuarios,
  mockAsignaciones,
} from '../data/mockData.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const STORAGE_KEY = 'biocheck_personal_data'
const STORAGE_KEY_USUARIOS = 'biocheck_usuarios_data'
const STORAGE_KEY_ASIGNACIONES = 'biocheck_asignaciones_data'

function inactivarVinculadosEnColeccion(storageKey, semillaDefecto, idPersonalNum) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0
    const raw = window.localStorage.getItem(storageKey)
    const base = raw ? JSON.parse(raw) : [...semillaDefecto]
    if (!Array.isArray(base)) return 0
    let afectados = 0
    const actualizados = base.map((item) => {
      if (Number(item.id_personal) === idPersonalNum && item.estado !== 'Inactivo') {
        afectados += 1
        return { ...item, estado: 'Inactivo' }
      }
      return item
    })
    if (afectados > 0 || raw) {
      window.localStorage.setItem(storageKey, JSON.stringify(actualizados))
    }
    return afectados
  } catch (e) {
    console.error(`Error al inactivar registros vinculados en ${storageKey}:`, e)
    return 0
  }
}

function cargarDatosTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr) && arr.length > 0) return arr
      }
    }
  } catch (e) {
    console.error('Error al leer datos de personal desde localStorage:', e)
  }
  return [...mockPersonal]
}

function guardarDatosTest(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al persistir personal en localStorage:', e)
  }
}

function resolverCargaHoraria(valor, cargo) {
  if (cargo?.esAdministrativo()) return null
  if (valor === null || valor === undefined || valor === '') return null
  const num = Number(valor)
  return Number.isFinite(num) ? num : null
}

export const personalService = {
  async listar(filtros = null) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get('/personal', { query: filtros })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((item) => new Personal(item))
    }

    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosTest()
    return datos.map((item) => {
      const cargo = cargoService.obtenerPorId(item.id_cargo)
      return new Personal({ ...item, cargo })
    })
  },

  async obtenerPorId(id) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get(`/personal/${Number(id)}`)
      return resp?.data ? new Personal(resp.data) : null
    }

    await new Promise((resolve) => setTimeout(resolve, 80))
    const datos = cargarDatosTest()
    const encontrado = datos.find((p) => p.id_personal === Number(id))
    if (!encontrado) return null
    const cargo = cargoService.obtenerPorId(encontrado.id_cargo)
    const huellas = await huellaService.contarHuellas(encontrado.id_personal)
    return new Personal({ ...encontrado, cargo, huellas })
  },

  async crear(nuevoPersonal) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.post('/personal', nuevoPersonal)
      return new Personal(resp.data)
    }

    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarDatosTest()
    const ciNorm = String(nuevoPersonal.ci || '').trim()
    const rdaNorm = String(nuevoPersonal.rda || '').trim()

    if (datos.some((p) => String(p.ci).trim() === ciNorm)) {
      throw new Error(`La Cédula de Identidad "${ciNorm}" ya se encuentra registrada en el sistema.`)
    }
    if (datos.some((p) => String(p.rda).trim() === rdaNorm)) {
      throw new Error(`El código RDA "${rdaNorm}" ya se encuentra registrado para otro funcionario.`)
    }

    const idCargo = Number(nuevoPersonal.id_cargo || 2)
    const cargo = cargoService.obtenerPorId(idCargo)
    const maxId = datos.reduce((max, p) => Math.max(max, p.id_personal || 0), 0)
    const registro = {
      ...nuevoPersonal,
      id_personal: maxId + 1,
      id_cargo: idCargo,
      servicio: nuevoPersonal.servicio || '40112',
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
      item:
        nuevoPersonal.item !== null && nuevoPersonal.item !== undefined && nuevoPersonal.item !== ''
          ? Number(nuevoPersonal.item)
          : null,
      carga_horaria: resolverCargaHoraria(nuevoPersonal.carga_horaria, cargo),
      estado_laboral: String(nuevoPersonal.estado_laboral || 'Activo'),
      huellas: 0,
      tiene_huella: false,
    }

    datos.push(registro)
    guardarDatosTest(datos)
    return new Personal({ ...registro, cargo })
  },

  async actualizar(id, datosActualizados) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.put(`/personal/${Number(id)}`, datosActualizados)
      return new Personal(resp.data)
    }

    await new Promise((resolve) => setTimeout(resolve, 180))
    const datos = cargarDatosTest()
    const index = datos.findIndex((p) => p.id_personal === Number(id))
    if (index === -1) {
      throw new Error('No se encontró el funcionario para actualizar.')
    }

    const ciNorm = String(datosActualizados.ci ?? datos[index].ci ?? '').trim()
    const rdaNorm = String(datosActualizados.rda ?? datos[index].rda ?? '').trim()
    if (datos.some((p) => p.id_personal !== Number(id) && String(p.ci).trim() === ciNorm)) {
      throw new Error(`La Cédula de Identidad "${ciNorm}" ya pertenece a otro funcionario.`)
    }
    if (datos.some((p) => p.id_personal !== Number(id) && String(p.rda).trim() === rdaNorm)) {
      throw new Error(`El código RDA "${rdaNorm}" ya pertenece a otro funcionario.`)
    }

    const idCargo = Number(datosActualizados.id_cargo ?? datos[index].id_cargo)
    const cargo = cargoService.obtenerPorId(idCargo)
    const cargaInput =
      datosActualizados.carga_horaria !== undefined
        ? datosActualizados.carga_horaria
        : datos[index].carga_horaria

    const actualizado = {
      ...datos[index],
      ...datosActualizados,
      id_personal: Number(id),
      id_cargo: idCargo,
      ci: ciNorm,
      rda: rdaNorm,
      carga_horaria: resolverCargaHoraria(cargaInput, cargo),
    }
    datos[index] = actualizado
    guardarDatosTest(datos)
    return new Personal({ ...actualizado, cargo })
  },

  async actualizarConteoHuellas(id, totalHuellas) {
    if (!ES_ENTORNO_TEST) {
      return
    }
    const datos = cargarDatosTest()
    const index = datos.findIndex((p) => p.id_personal === Number(id))
    if (index !== -1) {
      datos[index].huellas = Number(totalHuellas)
      datos[index].tiene_huella = Number(totalHuellas) > 0
      guardarDatosTest(datos)
    }
  },

  async cambiarEstado(id, nuevoEstado) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.patch(`/personal/${Number(id)}/estado`, {
        estado_laboral: nuevoEstado,
      })
      return new Personal(resp.data)
    }
    return this.actualizar(id, { estado_laboral: nuevoEstado })
  },

  async eliminar(id) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.delete(`/personal/${Number(id)}`)
      return {
        success: true,
        modo: resp?.modo || 'baja_logica',
        personal: resp?.data ? new Personal(resp.data) : null,
        usuariosEliminados: resp?.usuariosInactivados || 0,
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosTest()
    const idNum = Number(id)
    const index = datos.findIndex((p) => Number(p.id_personal) === idNum)
    if (index === -1) {
      throw new Error('No se encontró el funcionario a dar de baja.')
    }

    if (String(datos[index].estado_laboral || '').toLowerCase().includes('baja')) {
      throw new Error('El funcionario ya se encuentra en estado de Baja Lógica.')
    }

    // Baja estrictamente lógica (nunca borrado físico)
    datos[index] = {
      ...datos[index],
      estado_laboral: 'Baja Lógica',
    }
    guardarDatosTest(datos)

    const usuariosInactivados = inactivarVinculadosEnColeccion(
      STORAGE_KEY_USUARIOS,
      mockUsuarios,
      idNum,
    )
    inactivarVinculadosEnColeccion(STORAGE_KEY_ASIGNACIONES, mockAsignaciones, idNum)

    const cargo = cargoService.obtenerPorId(datos[index].id_cargo)
    return {
      success: true,
      modo: 'baja_logica',
      personal: new Personal({ ...datos[index], cargo }),
      usuariosEliminados: usuariosInactivados,
    }
  },
}
