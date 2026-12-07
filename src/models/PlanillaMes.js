/**
 * Entidad PlanillaMes
 * Representa la consolidación mensual del registro de asistencia de un funcionario escolar
 * para planillas normativas distritales (DDE Oruro / SIE 81230110).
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
    dias_trabajados = null,
    horas_pagadas = null,
    horas_trabajadas = null,
    puntuales = 0,
    tolerancias = 0,
    atrasos = 0,
    minutos_atraso_total = 0,
    licencias_autorizadas = 0,
    faltas_injustificadas = 0,
    porcentaje_asistencia = 100,
    estado_cierre = 'Conforme',
    observaciones = '',
    observaciones_reporte = '',
    numero_correlativo = null,
    servicio = '40112',
    asignatura_grado = '',
  } = {}) {
    this.id_personal = Number(id_personal)
    this.funcionario = funcionario || null
    this.mes = Number(mes)
    this.nombre_mes = String(nombre_mes)
    this.gestion = Number(gestion)
    this.dias_habiles = Number(dias_habiles || 21)
    this.dias_asistidos = Number(dias_asistidos || 0)
    this.dias_trabajados =
      dias_trabajados !== null && dias_trabajados !== undefined
        ? Number(dias_trabajados)
        : this.dias_asistidos + Number(licencias_autorizadas || 0)
    this.horas_pagadas =
      horas_pagadas !== null && horas_pagadas !== undefined ? Number(horas_pagadas) : null
    this.horas_trabajadas =
      horas_trabajadas !== null && horas_trabajadas !== undefined ? Number(horas_trabajadas) : null
    this.puntuales = Number(puntuales || 0)
    this.tolerancias = Number(tolerancias || 0)
    this.atrasos = Number(atrasos || 0)
    this.minutos_atraso_total = Number(minutos_atraso_total || 0)
    this.licencias_autorizadas = Number(licencias_autorizadas || 0)
    this.faltas_injustificadas = Number(faltas_injustificadas || 0)
    this.porcentaje_asistencia = Number(porcentaje_asistencia ?? 100)
    this.estado_cierre = String(estado_cierre || 'Conforme')
    this.observaciones = String(observaciones || observaciones_reporte || '').trim()
    this.numero_correlativo = numero_correlativo !== null ? Number(numero_correlativo) : null
    this.servicio = String(servicio || '40112')
    this.asignatura_grado = String(asignatura_grado || '')
  }

  get esObservado() {
    return this.estado_cierre === 'Observado'
  }

  get varianteEstado() {
    switch (this.estado_cierre) {
      case 'Conforme':
        return 'success'
      case 'Observado':
        return 'warning'
      case 'Sanción':
      case 'Falta':
        return 'danger'
      default:
        return 'neutral'
    }
  }
}
