/**
 * Entidad Rol según el Modelo Conceptual de UWE (Fase 2).
 */
export class Rol {
  constructor({ id_rol = 0, nombre_rol = '', descripcion = '' } = {}) {
    this.id_rol = Number(id_rol)
    this.nombre_rol = String(nombre_rol)
    this.descripcion = String(descripcion)
  }

  get nombre() {
    return this.nombre_rol
  }

  get id() {
    return this.id_rol
  }

  static ROLES = {
    DIRECTORA: 'Directora',
    SECRETARIA: 'Secretaria',
    ADMINISTRADOR: 'Administrador',
    DOCENTE: 'Docente',
    KIOSCO: 'Kiosco',
  }

  /**
   * Mapea un cargo institucional hacia el identificador de rol RBAC sugerido.
   */
  static inferirIdRolPorCargo(idCargo) {
    const num = Number(idCargo)
    if (num === 1) return 1
    if (num === 7) return 2
    if (num === 8) return 3
    return 4
  }

  esDirectora() {
    return this.nombre_rol === Rol.ROLES.DIRECTORA
  }

  esSecretaria() {
    return this.nombre_rol === Rol.ROLES.SECRETARIA
  }

  esAdministrador() {
    return this.nombre_rol === Rol.ROLES.ADMINISTRADOR
  }

  esDocente() {
    return this.nombre_rol === Rol.ROLES.DOCENTE
  }
}
