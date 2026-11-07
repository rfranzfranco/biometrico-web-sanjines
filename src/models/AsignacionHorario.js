/**
 * Entidad AsignacionHorario según el Modelo Conceptual de UWE y esquema institucional t_asignacion_horario.
 */
export class AsignacionHorario {
  constructor({
    id_asignacion = 0,
    id_personal = 0,
    id_horario = 0,
    estado = 'Activo',
  } = {}) {
    this.id_asignacion = Number(id_asignacion)
    this.id_personal = Number(id_personal)
    this.id_horario = Number(id_horario)
    this.estado = String(estado)
  }

  estaActivo() {
    return this.estado.toLowerCase() === 'activo'
  }
}
