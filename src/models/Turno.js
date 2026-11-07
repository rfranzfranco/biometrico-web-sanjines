/**
 * Entidad Turno según el Modelo Conceptual de UWE y esquema institucional t_turno.
 */
export class Turno {
  constructor({
    id_turno = 1,
    nombre_turno = 'Mañana',
    tolerancia_minutos = 5,
    hora_inicio_defecto = '08:00',
    hora_fin_defecto = '12:30',
  } = {}) {
    this.id_turno = Number(id_turno)
    this.nombre_turno = String(nombre_turno)
    this.tolerancia_minutos = Number(tolerancia_minutos)
    this.hora_inicio_defecto = String(hora_inicio_defecto)
    this.hora_fin_defecto = String(hora_fin_defecto)
  }

  esManana() {
    return this.nombre_turno.toLowerCase() === 'mañana'
  }

  esTarde() {
    return this.nombre_turno.toLowerCase() === 'tarde'
  }

  get descripcionCompleta() {
    return `${this.nombre_turno} (${this.hora_inicio_defecto} a ${this.hora_fin_defecto} • Tol: ${this.tolerancia_minutos}m)`
  }
}
