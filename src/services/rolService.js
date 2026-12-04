import { Rol } from '../models/Rol.js'
import { apiClient, getStoredToken } from '../utils/apiClient.js'

const ROLES_DEFAULT = [
  {
    id_rol: 1,
    nombre_rol: 'Directora',
    descripcion: 'Supervisión, fiscalización general y dictamen de licencias',
  },
  {
    id_rol: 2,
    nombre_rol: 'Secretaria',
    descripcion: 'Operación diaria, control de asistencia y registro de personal',
  },
  {
    id_rol: 3,
    nombre_rol: 'Administrador',
    descripcion: 'Configuración técnica, seguridad, gestión de cuentas y auditoría',
  },
  {
    id_rol: 4,
    nombre_rol: 'Docente',
    descripcion: 'Consulta de marcaciones propias y trámites de licencias',
  },
]

let rolesCache = ROLES_DEFAULT.map((r) => new Rol(r))

export const rolService = {
  async listar() {
    if (getStoredToken() && import.meta.env.MODE !== 'test') {
      try {
        const resp = await apiClient.get('/roles')
        const lista = Array.isArray(resp?.data) ? resp.data : []
        if (lista.length > 0) {
          rolesCache = lista.map((r) => new Rol(r))
        }
        return rolesCache
      } catch (err) {
        console.warn('No se pudo cargar /api/roles, usando catálogo por defecto:', err.message)
      }
    }
    return rolesCache
  },

  obtenerPorId(id) {
    const rol = rolesCache.find((r) => r.id_rol === Number(id))
    return rol ? new Rol(rol) : null
  },
}
