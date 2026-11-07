import { TipoLicencia } from './TipoLicencia.js'

/**
 * Entidad Justificacion / Solicitud de Licencia
 * Conforme al Modelo Conceptual UWE y esquema institucional t_justificacion.
 */
export class Justificacion {
  constructor({
    id_justificacion = 0,
    id_personal = 0,
    funcionario = null,
    id_tipo_licencia = 5,
    tipo_licencia = null,
    fecha_solicitud = '',
    fecha_inicio = '',
    fecha_fin = '',
    dias_solicitados = 1,
    motivo = '',
    documento_adjunto = '',
    tipo_documento = '',
    estado = 'Pendiente',
    dictaminado_por = '',
    fecha_dictamen = '',
    observacion_dictamen = '',
  } = {}) {
    this.id_justificacion = Number(id_justificacion)
    this.id_personal = Number(id_personal)
    this.funcionario = funcionario || null
    this.id_tipo_licencia = Number(id_tipo_licencia)
    this.tipo_licencia =
      tipo_licencia || TipoLicencia.obtenerPorId(this.id_tipo_licencia)
    this.fecha_solicitud = String(fecha_solicitud || new Date().toISOString().split('T')[0])
    this.fecha_inicio = String(fecha_inicio || this.fecha_solicitud)
    this.fecha_fin = String(fecha_fin || this.fecha_inicio)
    this.dias_solicitados = Number(dias_solicitados || 1)
    this.motivo = String(motivo || '').trim()
    this.documento_adjunto = String(documento_adjunto || '')
    this.tipo_documento = String(tipo_documento || this.tipo_licencia?.tipoDocumentoRequerido || '')
    this.estado = String(estado || 'Pendiente')
    this.dictaminado_por = String(dictaminado_por || '')
    this.fecha_dictamen = String(fecha_dictamen || '')
    this.observacion_dictamen = String(observacion_dictamen || '').trim()
  }

  get esPendiente() {
    return this.estado === 'Pendiente'
  }

  get esAprobada() {
    return this.estado === 'Aprobada'
  }

  get esRechazada() {
    return this.estado === 'Rechazada'
  }

  get esCancelada() {
    return this.estado === 'Cancelada'
  }

  get estaVigenteHoy() {
    if (!this.esAprobada) return false
    const hoy = new Date().toISOString().split('T')[0]
    return this.fecha_inicio <= hoy && hoy <= this.fecha_fin
  }

  get estaConcluida() {
    if (!this.esAprobada) return false
    const hoy = new Date().toISOString().split('T')[0]
    return hoy > this.fecha_fin
  }

  get rangoFechasTexto() {
    if (this.fecha_inicio === this.fecha_fin) {
      return `${this.fecha_inicio} (1 jornada)`
    }
    const d = this.dias_solicitados
    return `${this.fecha_inicio} al ${this.fecha_fin} (${d} ${d === 1 ? 'día' : 'días'})`
  }

  get badgeEstadoClass() {
    switch (this.estado) {
      case 'Aprobada':
        return 'badge-success text-white'
      case 'Pendiente':
        return 'badge-warning text-white'
      case 'Rechazada':
        return 'badge-error text-white'
      case 'Cancelada':
        return 'badge-ghost text-base-content/60'
      default:
        return 'badge-ghost text-base-content/70'
    }
  }
}
