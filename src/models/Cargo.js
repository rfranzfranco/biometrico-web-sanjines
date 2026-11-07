/**
 * Entidad Cargo según el Modelo Conceptual de UWE y esquema institucional t_cargo.
 */
export class Cargo {
  constructor({
    id_cargo = 0,
    codigo_cargo = '',
    nombre_cargo = '',
    tipo_personal = 'Docente',
  } = {}) {
    this.id_cargo = Number(id_cargo)
    this.codigo_cargo = String(codigo_cargo)
    this.nombre_cargo = String(nombre_cargo)
    this.tipo_personal = String(tipo_personal)
  }

  esDocente() {
    return this.tipo_personal.toLowerCase() === 'docente'
  }

  esAdministrativo() {
    return this.tipo_personal.toLowerCase() === 'administrativo'
  }
}
