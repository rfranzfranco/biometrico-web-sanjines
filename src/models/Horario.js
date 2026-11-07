/**
 * Entidad Horario según el Modelo Conceptual de UWE y esquema institucional t_horario.
 */
export class Horario {
  constructor({
    id_horario = 0,
    id_turno = 1,
    dia_semana = 'Lunes',
    hora_entrada = '08:00',
    hora_salida = '12:30',
    vigencia_gestion = 2026,
  } = {}) {
    this.id_horario = Number(id_horario)
    this.id_turno = Number(id_turno)
    this.dia_semana = String(dia_semana)
    this.hora_entrada = String(hora_entrada)
    this.hora_salida = String(hora_salida)
    this.vigencia_gestion = Number(vigencia_gestion)
  }

  get descripcion() {
    return `${this.dia_semana}: ${this.hora_entrada} a ${this.hora_salida}`
  }
}
