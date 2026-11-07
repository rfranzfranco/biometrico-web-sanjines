/**
 * Entidad PlanillaMes
 * Representa la consolidación mensual del registro de asistencia de un funcionario escolar
 * para planillas normativas distritales (DDE Oruro / SIE).
 */
export class PlanillaMes {
  constructor({
    id_personal = 0,
    funcionario = null,
    mes = 11,
    nombre_mes = 'Noviembre',
    gestion = 2026,
    dias_habiles = 21,
    dias_asistidos = 0,
    puntuales = 0,
    tolerancias = 0,
    atrasos = 0,
    minutos_atraso_total = 0,
    licencias_autorizadas = 0,
    faltas_injustificadas = 0,
    porcentaje_asistencia = 100,
    estado_cierre = 'Conforme',
    observaciones = '',
  } = {}) {
    this.id_personal = Number(id_personal)
    this.funcionario = funcionario || null
    this.mes = Number(mes)
    this.nombre_mes = String(nombre_mes)
    this.gestion = Number(gestion)
    this.dias_habiles = Number(dias_habiles || 21)
    this.dias_asistidos = Number(dias_asistidos || 0)
    this.puntuales = Number(puntuales || 0)
    this.tolerancias = Number(tolerancias || 0)
    this.atrasos = Number(atrasos || 0)
    this.minutos_atraso_total = Number(minutos_atraso_total || 0)
    this.licencias_autorizadas = Number(licencias_autorizadas || 0)
    this.faltas_injustificadas = Number(faltas_injustificadas || 0)
    this.porcentaje_asistencia = Number(porcentaje_asistencia || 100)
    this.estado_cierre = String(estado_cierre || 'Conforme')
    this.observaciones = String(observaciones || '').trim()
  }

  get esConforme() {
    return this.estado_cierre === 'Conforme'
  }

  get esObservado() {
    return this.estado_cierre === 'Observado'
  }

  get badgeEstadoClass() {
    switch (this.estado_cierre) {
      case 'Conforme':
        return 'badge-success text-white'
      case 'Observado':
        return 'badge-warning text-white'
      case 'Sanción':
      case 'Falta':
        return 'badge-error text-white'
      default:
        return 'badge-ghost text-base-content/70'
    }
  }
}
