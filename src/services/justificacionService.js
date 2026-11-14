import { Justificacion } from '../models/Justificacion.js'
import { TipoLicencia } from '../models/TipoLicencia.js'
import { personalService } from './personalService.js'
import { mockJustificaciones } from '../data/mockData.js'

const STORAGE_KEY = 'biocheck_justificaciones_data'

function cargarDatosPersistidos() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr) && arr.length > 0) {
          return arr
        }
      }
    }
  } catch (err) {
    console.error('Error al leer justificaciones de localStorage:', err)
  }
  return [...mockJustificaciones]
}

function guardarDatosPersistidos(datos) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos))
    }
  } catch (err) {
    console.error('Error al persistir justificaciones en localStorage:', err)
  }
}

export const justificacionService = {
  /**
   * Obtiene la fecha de hoy en formato YYYY-MM-DD
   */
  getFechaHoyISO() {
    return new Date().toISOString().split('T')[0]
  },

  /**
   * Calcula el número de días inclusivos entre dos fechas ISO YYYY-MM-DD
   */
  calcularDias(fechaInicio, fechaFin) {
    if (!fechaInicio || !fechaFin) return 1
    const inicio = new Date(`${fechaInicio}T00:00:00`)
    const fin = new Date(`${fechaFin}T00:00:00`)
    const diffMs = fin.getTime() - inicio.getTime()
    if (diffMs < 0) return 1
    const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1
    return diffDias
  },

  /**
   * Lista todas las justificaciones enriquecidas con los datos del funcionario escolar.
   */
  async listarTodas() {
    await new Promise((resolve) => setTimeout(resolve, 80))
    const raw = cargarDatosPersistidos()
    const funcionarios = await personalService.listar()
    const mapFuncionarios = new Map(funcionarios.map((f) => [f.id_personal, f]))

    const instancias = raw.map((item) => {
      const funcionario = mapFuncionarios.get(item.id_personal) || null
      const tipoLicencia = TipoLicencia.obtenerPorId(item.id_tipo_licencia)
      return new Justificacion({
        ...item,
        funcionario,
        tipo_licencia: tipoLicencia,
      })
    })

    // Ordenar: primero las más recientes y las pendientes primero
    instancias.sort((a, b) => {
      if (a.esPendiente && !b.esPendiente) return -1
      if (!a.esPendiente && b.esPendiente) return 1
      return b.fecha_solicitud.localeCompare(a.fecha_solicitud)
    })

    return instancias
  },

  /**
   * Lista las justificaciones correspondientes a un funcionario específico.
   */
  async listarPorFuncionario(idPersonal) {
    const todas = await this.listarTodas()
    const num = Number(idPersonal)
    return todas.filter((j) => j.id_personal === num)
  },

  /**
   * Registra una nueva solicitud de justificación en estado Pendiente.
   */
  async crear(datos) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const lista = cargarDatosPersistidos()

    const idPersonal = Number(datos.id_personal)
    if (!idPersonal) {
      throw new Error('Debe seleccionar el funcionario solicitante.')
    }

    const fechaInicio = String(datos.fecha_inicio || '').trim()
    const fechaFin = String(datos.fecha_fin || fechaInicio).trim()

    if (!fechaInicio || !fechaFin) {
      throw new Error('Debe especificar las fechas de inicio y finalización.')
    }

    if (fechaFin < fechaInicio) {
      throw new Error('La fecha de finalización no puede ser anterior a la fecha de inicio.')
    }

    const motivo = String(datos.motivo || '').trim()
    if (!motivo || motivo.length < 10) {
      throw new Error('El motivo debe contener al menos 10 caracteres explicativos.')
    }

    const idTipo = Number(datos.id_tipo_licencia || 4)
    const tipo = TipoLicencia.obtenerPorId(idTipo)
    const dias = this.calcularDias(fechaInicio, fechaFin)

    const nuevoId =
      lista.length > 0 ? Math.max(...lista.map((x) => Number(x.id_justificacion) || 0)) + 1 : 1

    const nuevoRegistro = {
      id_justificacion: nuevoId,
      id_personal: idPersonal,
      id_tipo_licencia: idTipo,
      fecha_solicitud: datos.fecha_solicitud || this.getFechaHoyISO(),
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      dias_solicitados: dias,
      motivo,
      documento_adjunto: datos.documento_adjunto || `${tipo.codigo}_Respaldo_${Date.now()}.pdf`,
      tipo_documento: datos.tipo_documento || tipo.tipoDocumentoRequerido,
      estado: 'Pendiente',
      dictaminado_por: '',
      fecha_dictamen: '',
      observacion_dictamen: '',
    }

    lista.unshift(nuevoRegistro)
    guardarDatosPersistidos(lista)

    const funcionario = await personalService.obtenerPorId(idPersonal)
    return new Justificacion({
      ...nuevoRegistro,
      funcionario,
      tipo_licencia: tipo,
    })
  },

  /**
   * Dictamina una solicitud (Aprobar o Rechazar) y sincroniza el estado laboral del personal.
   */
  async dictaminar(idJustificacion, { decision, observacion, dictaminadoPor }) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const lista = cargarDatosPersistidos()
    const index = lista.findIndex((j) => Number(j.id_justificacion) === Number(idJustificacion))

    if (index === -1) {
      throw new Error('No se encontró la solicitud de justificación especificada.')
    }

    if (decision !== 'Aprobada' && decision !== 'Rechazada') {
      throw new Error('La resolución debe ser "Aprobada" o "Rechazada".')
    }

    if (decision === 'Rechazada' && (!observacion || observacion.trim().length < 5)) {
      throw new Error('Debe fundamentar el motivo del rechazo institucional.')
    }

    const ahora = new Date()
    const fechaHoraDictamen = `${this.getFechaHoyISO()} ${ahora.toTimeString().split(' ')[0]}`

    lista[index] = {
      ...lista[index],
      estado: decision,
      dictaminado_por: dictaminadoPor || 'Dirección Institucional',
      fecha_dictamen: fechaHoraDictamen,
      observacion_dictamen: observacion ? observacion.trim() : (decision === 'Aprobada' ? 'Licencia autorizada por Dirección Institucional.' : ''),
    }

    guardarDatosPersistidos(lista)

    // Sincronización automática inmediata del estado laboral
    await this.sincronizarEstadosLaborales()

    const funcionario = await personalService.obtenerPorId(lista[index].id_personal)
    const tipo = TipoLicencia.obtenerPorId(lista[index].id_tipo_licencia)

    return new Justificacion({
      ...lista[index],
      funcionario,
      tipo_licencia: tipo,
    })
  },

  /**
   * Permite al solicitante cancelar una solicitud mientras se encuentre en estado Pendiente.
   */
  async cancelar(idJustificacion) {
    await new Promise((resolve) => setTimeout(resolve, 100))
    const lista = cargarDatosPersistidos()
    const index = lista.findIndex((j) => Number(j.id_justificacion) === Number(idJustificacion))

    if (index === -1) {
      throw new Error('No se encontró la solicitud.')
    }

    if (lista[index].estado !== 'Pendiente') {
      throw new Error('Solo se pueden cancelar solicitudes que aún estén en estado Pendiente.')
    }

    lista[index].estado = 'Cancelada'
    guardarDatosPersistidos(lista)
    return true
  },

  /**
   * Sincroniza automáticamente el estado laboral de los funcionarios en personalService:
   * - Si un funcionario tiene una licencia 'Aprobada' y hoy está en [fecha_inicio, fecha_fin],
   *   se asegura de que su estado laboral sea 'Licencia'.
   * - Si no tiene licencia activa hoy y su estado era 'Licencia', se restaura a 'Activo'.
   */
  async sincronizarEstadosLaborales() {
    const lista = cargarDatosPersistidos()
    const hoy = this.getFechaHoyISO()

    // Identificar funcionarios con licencia aprobada en curso hoy
    const idsConLicenciaActiva = new Set(
      lista
        .filter((j) => j.estado === 'Aprobada' && j.fecha_inicio <= hoy && hoy <= j.fecha_fin)
        .map((j) => Number(j.id_personal)),
    )

    const funcionarios = await personalService.listar()
    let modificados = 0

    for (const f of funcionarios) {
      const debeEstarEnLicencia = idsConLicenciaActiva.has(Number(f.id_personal))

      if (debeEstarEnLicencia && f.estado_laboral !== 'Licencia') {
        await personalService.cambiarEstado(f.id_personal, 'Licencia')
        modificados++
      } else if (!debeEstarEnLicencia && f.estado_laboral === 'Licencia') {
        // Restaurar a Activo al concluir el período
        await personalService.cambiarEstado(f.id_personal, 'Activo')
        modificados++
      }
    }

    return modificados
  },

  /**
   * Calcula las métricas institucionales de licencias
   */
  async obtenerMetricas() {
    const todas = await this.listarTodas()
    const hoy = this.getFechaHoyISO()

    const pendientes = todas.filter((j) => j.estado === 'Pendiente').length
    const activasHoy = todas.filter(
      (j) => j.estado === 'Aprobada' && j.fecha_inicio <= hoy && hoy <= j.fecha_fin,
    ).length
    const aprobadas = todas.filter((j) => j.estado === 'Aprobada').length
    const rechazadas = todas.filter((j) => j.estado === 'Rechazada').length

    return {
      total: todas.length,
      pendientes,
      activasHoy,
      aprobadas,
      rechazadas,
    }
  },
}
