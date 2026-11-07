import { HuellaBiometrica } from '../models/HuellaBiometrica.js'
import { mockHuellas } from '../data/mockData.js'

const STORAGE_KEY = 'biocheck_huellas_data'

function cargarHuellasPersistidas() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr)) {
          return arr
        }
      }
    }
  } catch (e) {
    console.error('Error al leer huellas desde localStorage:', e)
  }
  return [...mockHuellas]
}

function guardarHuellas(lista) {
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
    await new Promise((resolve) => setTimeout(resolve, 60))
    const datos = cargarHuellasPersistidas()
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

  async guardarHuella(idPersonal, numeroDedo) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    const datos = cargarHuellasPersistidas()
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
      // Reemplazar la huella del dedo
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

    guardarHuellas(datos)
    const total = datos.filter((h) => h.id_personal === idNum).length
    return { success: true, total }
  },

  async eliminarHuella(idPersonal, numeroDedo) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const datos = cargarHuellasPersistidas()
    const idNum = Number(idPersonal)
    const dedoNum = Number(numeroDedo)

    const filtrados = datos.filter((h) => !(h.id_personal === idNum && h.numero_dedo === dedoNum))
    guardarHuellas(filtrados)

    const total = filtrados.filter((h) => h.id_personal === idNum).length
    return { success: true, total }
  },
}
