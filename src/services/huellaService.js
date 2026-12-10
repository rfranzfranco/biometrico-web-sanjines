// Servicio dual de huellas biométricas (enrolamiento, eliminación y cotejo 1:N) con respaldo en MODE === 'test'.
import { HuellaBiometrica } from '../models/HuellaBiometrica.js'
import { apiClient } from '../utils/apiClient.js'
import { mockHuellas } from '../data/mockData.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const STORAGE_KEY = 'biocheck_huellas_data'

function cargarHuellasTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr)) return arr
      }
    }
  } catch (e) {
    console.error('Error al leer huellas desde localStorage:', e)
  }
  return [...mockHuellas]
}

function guardarHuellasTest(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al guardar huellas en localStorage:', e)
  }
}

export const huellaService = {
  async obtenerHuellasPorPersonal(idPersonal) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get(`/personal/${Number(idPersonal)}/huellas`)
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((h) => new HuellaBiometrica(h))
    }

    await new Promise((resolve) => setTimeout(resolve, 60))
    const datos = cargarHuellasTest()
    return datos
      .filter((h) => h.id_personal === Number(idPersonal))
      .map((h) => new HuellaBiometrica(h))
  },

  async obtenerDedosRegistrados(idPersonal) {
    const huellas = await this.obtenerHuellasPorPersonal(idPersonal)
    return huellas.map((h) => h.numero_dedo)
  },

  async contarHuellas(idPersonal) {
    const huellas = await this.obtenerHuellasPorPersonal(idPersonal)
    return huellas.length
  },

  async obtenerPlantillasParaCotejo({ soloActivos = false } = {}) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get('/personal/huellas/cotejo', {
        query: soloActivos ? { solo_activos: 'true' } : null,
      })
      return Array.isArray(resp?.data) ? resp.data : []
    }
    return []
  },

  async guardarHuella(idPersonal, numeroDedo, { calidadMuestra = 100, plantillaFmd = null } = {}) {
    if (!ES_ENTORNO_TEST) {
      const payload = {
        numero_dedo: Number(numeroDedo),
        calidad_muestra: Number(calidadMuestra),
      }
      if (plantillaFmd) {
        payload.plantilla_fmd = plantillaFmd
      }
      const resp = await apiClient.post(`/personal/${Number(idPersonal)}/huellas`, payload)
      return { success: true, total: Number(resp?.total || 0), renovada: Boolean(resp?.renovada) }
    }

    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarHuellasTest()
    const idNum = Number(idPersonal)
    const dedoNum = Number(numeroDedo)

    const huellasExistentes = datos.filter((h) => h.id_personal === idNum)
    const yaRegistrado = huellasExistentes.some((h) => h.numero_dedo === dedoNum)

    if (!yaRegistrado && huellasExistentes.length >= 3) {
      throw new Error(
        'El funcionario ya tiene registradas 3 huellas (límite máximo permitido). Elimine una para registrar un nuevo dedo.',
      )
    }

    if (yaRegistrado) {
      const idx = datos.findIndex((h) => h.id_personal === idNum && h.numero_dedo === dedoNum)
      if (idx !== -1) {
        datos[idx].fecha_registro = new Date().toISOString()
      }
    } else {
      const maxId = datos.reduce((max, h) => Math.max(max, h.id_huella || 0), 0)
      datos.push({
        id_huella: maxId + 1,
        id_personal: idNum,
        numero_dedo: dedoNum,
        calidad_muestra: 100,
        fecha_registro: new Date().toISOString(),
      })
    }

    guardarHuellasTest(datos)
    const total = datos.filter((h) => h.id_personal === idNum).length
    return { success: true, total }
  },

  async eliminarHuella(idPersonal, numeroDedo) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.delete(
        `/personal/${Number(idPersonal)}/huellas/${Number(numeroDedo)}`,
      )
      return { success: true, total: Number(resp?.total || 0) }
    }

    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarHuellasTest()
    const idNum = Number(idPersonal)
    const dedoNum = Number(numeroDedo)

    const filtrados = datos.filter((h) => !(h.id_personal === idNum && h.numero_dedo === dedoNum))
    guardarHuellasTest(filtrados)

    const total = filtrados.filter((h) => h.id_personal === idNum).length
    return { success: true, total }
  },
}
