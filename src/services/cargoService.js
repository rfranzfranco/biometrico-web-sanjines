import { Cargo } from '../models/Cargo.js'
import { mockCargos } from '../data/mockData.js'

export const cargoService = {
  async listar() {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return mockCargos.map((c) => new Cargo(c))
  },

  obtenerPorId(id) {
    const cargo = mockCargos.find((c) => c.id_cargo === Number(id))
    return cargo ? new Cargo(cargo) : null
  },
}
