/**
 * Entidad Turno según el Modelo Conceptual de UWE y esquema institucional t_turno.
 */
export class Turno {
  constructor({
    id_turno = 1,
    nombre_turno = 'Mañana',
    tolerancia_minutos = 5,
    hora_inicio_defecto = null,
    hora_fin_defecto = null,
  } = {}) {
    this.id_turno = Number(id_turno)
    this.nombre_turno = String(nombre_turno)
    this.tolerancia_minutos = Number(tolerancia_minutos)

    const esTurnoTarde = this.nombre_turno.toLowerCase() === 'tarde'
    this.hora_inicio_defecto = String(hora_inicio_defecto || (esTurnoTarde ? '13:30' : '08:00'))
    this.hora_fin_defecto = String(hora_fin_defecto || (esTurnoTarde ? '18:00' : '12:30'))
  }

  esManana() {
    return this.nombre_turno.toLowerCase() === 'mañana'
  }

  esTarde() {
    return this.nombre_turno.toLowerCase() === 'tarde'
  }
}
