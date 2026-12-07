import { TipoLicencia } from './TipoLicencia.js'

function fechaLocalHoyISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function normalizarTipoLicencia(raw, idFallback) {
  if (!raw) return TipoLicencia.obtenerPorId(idFallback)
  const id = Number(raw.id ?? raw.id_tipo_justificacion ?? raw.id_tipo_licencia ?? idFallback)
  const nombre = String(raw.nombre ?? raw.nombre_tipo ?? 'Licencia')
  return {
    id,
    id_tipo_justificacion: id,
    id_tipo_licencia: id,
    codigo: String(raw.codigo || ''),
    nombre,
    nombre_tipo: nombre,
    descripcion: String(raw.descripcion || ''),
    diasSugeridos: raw.diasSugeridos ?? raw.dias_sugeridos ?? null,
    requiereDocumento: Boolean(raw.requiereDocumento ?? raw.requiere_adjunto ?? false),
    tipoDocumentoRequerido: String(
      raw.tipoDocumentoRequerido ?? raw.tipo_documento_requerido ?? '',
    ),
  }
}

function normalizarFuncionario(f) {
  if (!f) return null
  const nombreCompleto =
    f.nombreCompleto ||
    [f.nombres, f.apellido_paterno, f.apellido_materno].filter(Boolean).join(' ').trim()
  const iniciales =
    f.iniciales ||
    (nombreCompleto
      ? nombreCompleto
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => s[0])
          .join('')
          .toUpperCase()
      : 'FS')
  return {
    ...f,
    nombreCompleto,
    iniciales,
    nombreCargo: f.nombreCargo || f.cargo?.nombre_cargo || f.nombre_cargo || 'Personal',
  }
}

/**
 * Entidad Justificacion / Solicitud de Licencia
 * Conforme al Modelo Conceptual UWE y esquema institucional t_justificacion.
 */
export class Justificacion {
  constructor({
    id_justificacion = 0,
    id_personal = 0,
    funcionario = null,
    id_tipo_licencia = null,
    id_tipo_justificacion = null,
    tipo_licencia = null,
    fecha_solicitud = '',
    fecha_inicio = '',
    fecha_fin = '',
    dias_solicitados = 1,
    motivo = '',
    documento_adjunto = '',
    tiene_adjunto = null,
    url_adjunto = null,
    tipo_documento = '',
    estado = null,
    estado_aprobacion = null,
    dictaminado_por = '',
    fecha_dictamen = '',
    observacion_dictamen = '',
  } = {}) {
    const idTipo = Number(id_tipo_licencia ?? id_tipo_justificacion ?? 5)
    this.id_justificacion = Number(id_justificacion)
    this.id_personal = Number(id_personal)
    this.funcionario = normalizarFuncionario(funcionario)
    this.id_tipo_licencia = idTipo
    this.id_tipo_justificacion = idTipo
    this.tipo_licencia = normalizarTipoLicencia(tipo_licencia, idTipo)
    this.fecha_solicitud = String(fecha_solicitud || fechaLocalHoyISO())
    this.fecha_inicio = String(fecha_inicio || this.fecha_solicitud)
    this.fecha_fin = String(fecha_fin || this.fecha_inicio)
    this.dias_solicitados = Number(dias_solicitados || 1)
    this.motivo = String(motivo || '').trim()
    this.documento_adjunto = String(documento_adjunto || '')
    this.tiene_adjunto =
      tiene_adjunto !== null ? Boolean(tiene_adjunto) : Boolean(this.documento_adjunto)
    this.url_adjunto = url_adjunto || null
    this.tipo_documento = String(tipo_documento || this.tipo_licencia?.tipoDocumentoRequerido || '')
    this.estado = String(estado || estado_aprobacion || 'Pendiente')
    this.estado_aprobacion = this.estado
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
    const hoy = fechaLocalHoyISO()
    return this.fecha_inicio <= hoy && hoy <= this.fecha_fin
  }

  get varianteEstado() {
    switch (this.estado) {
      case 'Aprobada':
        return 'success'
      case 'Pendiente':
        return 'warning'
      case 'Rechazada':
        return 'danger'
      case 'Cancelada':
      default:
        return 'neutral'
    }
  }
}
