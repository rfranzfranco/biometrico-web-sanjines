import { Cargo } from '../models/Cargo.js'
import { mockCargos } from '../data/mockData.js'
import { apiClient, getStoredToken } from '../utils/apiClient.js'

let cargosCache = mockCargos.map((c) => new Cargo(c))

export const cargoService = {
  async listar() {
    // Consultar API real cuando existe sesión JWT; conservar respaldo en entorno de pruebas aislado
    if (getStoredToken()) {
      try {
        const resp = await apiClient.get('/cargos')
        const lista = Array.isArray(resp?.data) ? resp.data : []
        cargosCache = lista.map((c) => new Cargo(c))
        return cargosCache
      } catch (err) {
        if (import.meta.env.MODE !== 'test') {
          throw err
        }
      }
    }
    return cargosCache
  },

  obtenerPorId(id) {
    const cargo = cargosCache.find((c) => c.id_cargo === Number(id))
    return cargo ? new Cargo(cargo) : null
  },
}
