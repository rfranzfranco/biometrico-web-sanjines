import { apiClient, getStoredToken } from '../utils/apiClient.js'

const SERVICIOS_DEFAULT = [
  {
    codigo_servicio: '40111',
    nivel: 'Inicial',
    descripcion: 'Educación Inicial en Familia Comunitaria',
  },
  {
    codigo_servicio: '40112',
    nivel: 'Primario',
    descripcion: 'Educación Primaria Comunitaria Vocacional',
  },
  {
    codigo_servicio: '40113',
    nivel: 'Secundario',
    descripcion: 'Educación Secundaria Comunitaria Productiva',
  },
]

let serviciosCache = [...SERVICIOS_DEFAULT]

export const servicioService = {
  async listar() {
    if (getStoredToken() && import.meta.env.MODE !== 'test') {
      try {
        const resp = await apiClient.get('/servicios')
        const lista = Array.isArray(resp?.data) ? resp.data : []
        if (lista.length > 0) {
          serviciosCache = lista
        }
        return serviciosCache
      } catch (err) {
        console.warn('No se pudo cargar /api/servicios, usando catálogo por defecto:', err.message)
      }
    }
    return serviciosCache
  },

  obtenerPorCodigo(codigo) {
    return serviciosCache.find((s) => s.codigo_servicio === String(codigo)) || null
  },

  obtenerPorNivel(nivel) {
    const norm = String(nivel || '').toLowerCase()
    return serviciosCache.find((s) => s.nivel.toLowerCase() === norm) || null
  },
}
