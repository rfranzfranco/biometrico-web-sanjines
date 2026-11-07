import { Personal } from '../models/Personal.js'
import { cargoService } from './cargoService.js'
import { huellaService } from './huellaService.js'
import { mockPersonal } from '../data/mockData.js'
import { apiFetch, isApiOnline } from '../utils/apiClient.js'

const STORAGE_KEY = 'biocheck_personal_data'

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
    // 1. Intento primario con API MySQL en vivo
    try {
      const online = await isApiOnline()
      if (online) {
        const datosApi = await apiFetch('/api/personal')
        if (Array.isArray(datosApi) && datosApi.length > 0) {
          guardarDatos(datosApi) // Sincronizar copia local
          return datosApi.map((item) => new Personal(item))
        }
      }
    } catch (e) {
      console.warn('Fallo al obtener personal desde API, usando respaldo local:', e.message)
    }

    // 2. Fallback resiliente a localStorage / mock
    await new Promise((resolve) => setTimeout(resolve, 120))
    const datos = cargarDatosPersistidos()
    return datos.map((item) => {
      const cargo = cargoService.obtenerPorId(item.id_cargo)
      return new Personal({ ...item, cargo })
    })
  },

  async obtenerPorId(id) {
    const numId = Number(id)
    const datos = cargarDatosPersistidos()
    const encontrado = datos.find((p) => p.id_personal === numId)
    if (!encontrado) return null
    const cargo = cargoService.obtenerPorId(encontrado.id_cargo)
    const huellas = await huellaService.contarHuellas(encontrado.id_personal)
    return new Personal({ ...encontrado, cargo, huellas })
  },

  async crear(nuevoPersonal) {
    const ciNorm = String(nuevoPersonal.ci || '').trim()
    const rdaNorm = String(nuevoPersonal.rda || '').trim()

    // 1. Sincronización en vivo con API MySQL si está en línea
    try {
      const online = await isApiOnline()
      if (online) {
        const respuesta = await apiFetch('/api/personal', {
          method: 'POST',
          body: JSON.stringify(nuevoPersonal),
        })
        const cargo = cargoService.obtenerPorId(respuesta.id_cargo)
        const instancia = new Personal({ ...respuesta, cargo })

        const datos = cargarDatosPersistidos()
        datos.push(respuesta)
        guardarDatos(datos)
        return instancia
      }
    } catch (e) {
      console.warn('Fallo al crear personal en API, aplicando local:', e.message)
    }

    // 2. Creación local
    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarDatosPersistidos()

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
      id_cargo: Number(nuevoPersonal.id_cargo || 4),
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
    const numId = Number(id)

    // 1. Sincronización en vivo con API MySQL si está en línea
    try {
      const online = await isApiOnline()
      if (online) {
        await apiFetch(`/api/personal/${numId}`, {
          method: 'PUT',
          body: JSON.stringify(datosActualizados),
        })
      }
    } catch (e) {
      console.warn('Fallo al actualizar en API, aplicando local:', e.message)
    }

    // 2. Actualización local
    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((p) => p.id_personal === numId)

    if (index === -1) {
      throw new Error('No se encontró el funcionario para actualizar.')
    }

    const ciNorm = String(datosActualizados.ci || '').trim()
    const rdaNorm = String(datosActualizados.rda || '').trim()

    if (datos.some((p) => p.id_personal !== numId && String(p.ci).trim() === ciNorm)) {
      throw new Error(`La Cédula de Identidad "${ciNorm}" ya pertenece a otro funcionario.`)
    }

    if (datos.some((p) => p.id_personal !== numId && String(p.rda).trim() === rdaNorm)) {
      throw new Error(`El código RDA "${rdaNorm}" ya pertenece a otro funcionario.`)
    }

    const actualizado = {
      ...datos[index],
      ...datosActualizados,
      id_personal: numId,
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
    const numId = Number(id)

    // 1. Eliminar en API MySQL si está en línea
    try {
      const online = await isApiOnline()
      if (online) {
        await apiFetch(`/api/personal/${numId}`, { method: 'DELETE' })
      }
    } catch (e) {
      console.warn('Fallo al eliminar en API, aplicando local:', e.message)
    }

    // 2. Eliminar localmente
    const datos = cargarDatosPersistidos()
    const index = datos.findIndex((p) => p.id_personal === numId)

    if (index === -1) {
      throw new Error('No se encontró el funcionario a eliminar.')
    }

    datos.splice(index, 1)
    guardarDatos(datos)
    return true
  },
}
