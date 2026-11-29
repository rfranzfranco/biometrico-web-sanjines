import { Cargo } from './Cargo.js'

/**
 * Entidad Personal según el Modelo Conceptual de UWE y esquema institucional t_personal.
 */
export class Personal {
  constructor({
    id_personal = 0,
    id_cargo = 0,
    cargo = null,
    servicio = '40112',
    ci = '',
    rda = '',
    nombres = '',
    apellido_paterno = '',
    apellido_materno = '',
    celular = '',
    especialidad = '',
    formacion = 'Maestro Normalista',
    categoria = '0',
    anos_servicio = 0,
    nivel = 'Primario',
    asignatura_grado = '',
    item = null,
    carga_horaria = null,
    estado_laboral = 'Activo',
    tiene_huella = false,
    huellas = 0,
  } = {}) {
    this.id_personal = Number(id_personal)
    this.id_cargo = Number(id_cargo)
    this.cargo =
      cargo instanceof Cargo
        ? cargo
        : new Cargo(typeof cargo === 'string' ? { nombre_cargo: cargo } : cargo || {})
    this.servicio = String(servicio || '40112')
    this.ci = String(ci || '')
    this.rda = String(rda || '')
    this.nombres = String(nombres || '')
    this.apellido_paterno = String(apellido_paterno || '')
    this.apellido_materno = String(apellido_materno || '')
    this.celular = String(celular || '')
    this.especialidad = String(especialidad || '')
    this.formacion = String(formacion || 'Maestro Normalista')
    this.categoria = String(categoria || '0')
    this.anos_servicio = Number(anos_servicio || 0)
    this.nivel = String(nivel || 'Primario')
    this.asignatura_grado = String(asignatura_grado || '')
    this.item =
      item !== null && item !== undefined && item !== '' && !Number.isNaN(Number(item))
        ? Number(item)
        : null

    const esAdmin = this.cargo?.esAdministrativo() || false
    if (
      esAdmin ||
      carga_horaria === null ||
      carga_horaria === undefined ||
      carga_horaria === ''
    ) {
      this.carga_horaria = null
    } else {
      const parsed = Number(carga_horaria)
      this.carga_horaria = Number.isFinite(parsed) ? parsed : null
    }

    this.estado_laboral = String(estado_laboral || 'Activo')
    this.huellas = Number(huellas || (tiene_huella ? 1 : 0))
    this.tiene_huella = Boolean(this.huellas > 0)
  }

  get apellidos() {
    return [this.apellido_paterno, this.apellido_materno].filter(Boolean).join(' ').trim()
  }

  get nombreCompleto() {
    return [this.nombres, this.apellidos].filter(Boolean).join(' ').trim()
  }

  get iniciales() {
    const n = (this.nombres || '').trim().charAt(0).toUpperCase()
    const a = (this.apellido_paterno || '').trim().charAt(0).toUpperCase()
    return `${n}${a}` || 'P'
  }

  get nombreCargo() {
    return this.cargo?.nombre_cargo || 'Personal'
  }

  get textoCargaHoraria() {
    return this.carga_horaria !== null && this.carga_horaria !== undefined
      ? `${this.carga_horaria} hrs/mes`
      : 'No aplica'
  }

  get varianteEstado() {
    if (this.estaActivo()) return 'success'
    if (this.estaEnLicencia()) return 'warning'
    if (this.esBajaLogica()) return 'danger'
    return 'secondary'
  }

  esDocente() {
    return this.cargo?.esDocente() || false
  }

  esAdministrativo() {
    return this.cargo?.esAdministrativo() || false
  }

  estaActivo() {
    return this.estado_laboral.toLowerCase() === 'activo'
  }

  estaEnLicencia() {
    return this.estado_laboral.toLowerCase() === 'licencia'
  }

  esBajaLogica() {
    return this.estado_laboral.toLowerCase().includes('baja')
  }
}
