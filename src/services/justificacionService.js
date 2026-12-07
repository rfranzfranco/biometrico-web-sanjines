import { Justificacion } from '../models/Justificacion.js'
import { TipoLicencia } from '../models/TipoLicencia.js'
import { personalService } from './personalService.js'
import { apiClient } from '../utils/apiClient.js'
import { mockJustificaciones } from '../data/mockData.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const STORAGE_KEY = 'biocheck_justificaciones_data'

function cargarDatosTest() {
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
    console.error('Error al leer justificaciones en entorno de prueba:', err)
  }
  return [...mockJustificaciones]
}

function guardarDatosTest(datos) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos))
    }
  } catch (err) {
    console.error('Error al persistir justificaciones en entorno de prueba:', err)
  }
}

function normalizarTipoApi(t) {
  const id = Number(t.id ?? t.id_tipo_justificacion ?? t.id_tipo_licencia)
  const nombre = String(t.nombre ?? t.nombre_tipo ?? '')
  return {
    id,
    id_tipo_justificacion: id,
    id_tipo_licencia: id,
    codigo: String(t.codigo || ''),
    nombre,
    nombre_tipo: nombre,
    descripcion: String(t.descripcion || ''),
    diasSugeridos: t.diasSugeridos ?? t.dias_sugeridos ?? null,
    requiereDocumento: Boolean(t.requiereDocumento ?? t.requiere_adjunto ?? false),
    tipoDocumentoRequerido: String(
      t.tipoDocumentoRequerido ?? t.tipo_documento_requerido ?? '',
    ),
  }
}

export const justificacionService = {
  /**
   * Obtiene la fecha local de hoy en formato YYYY-MM-DD.
   */
  getFechaHoyISO() {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  },

  /**
   * Calcula el número de días inclusivos entre dos fechas ISO YYYY-MM-DD.
   */
  calcularDias(fechaInicio, fechaFin) {
    if (!fechaInicio || !fechaFin) return 1
    const inicio = new Date(`${fechaInicio}T00:00:00`)
    const fin = new Date(`${fechaFin}T00:00:00`)
    const diffMs = fin.getTime() - inicio.getTime()
    if (diffMs < 0) return 1
    return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1
  },

  /**
   * Obtiene el catálogo oficial de tipos de justificación (GET /api/tipos-justificacion).
   */
  async listarTipos() {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get('/tipos-justificacion')
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map(normalizarTipoApi)
    }
    return TipoLicencia.getLista()
  },

  /**
   * Lista las justificaciones desde la API REST (GET /api/justificaciones).
   */
  async listarTodas(filtros = {}) {
    if (!ES_ENTORNO_TEST) {
      const query = {}
      if (filtros.estado && filtros.estado !== 'Todos') query.estado = filtros.estado
      if (filtros.id_tipo && filtros.id_tipo !== 'Todos') query.id_tipo = Number(filtros.id_tipo)
      if (filtros.id_personal) query.id_personal = Number(filtros.id_personal)
      if (filtros.q && String(filtros.q).trim()) query.q = String(filtros.q).trim()

      const resp = await apiClient.get('/justificaciones', { query })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((item) => new Justificacion(item))
    }

    await new Promise((resolve) => setTimeout(resolve, 80))
    const raw = cargarDatosTest()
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
    if (!ES_ENTORNO_TEST) {
      return this.listarTodas({ id_personal: Number(idPersonal) })
    }
    const todas = await this.listarTodas()
    const num = Number(idPersonal)
    return todas.filter((j) => j.id_personal === num)
  },

  /**
   * Registra una nueva solicitud con comprobante real mediante multipart/form-data (POST /api/justificaciones).
   */
  async crear(datos) {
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
    if (motivo.length < 10 || motivo.length > 255) {
      throw new Error('El motivo debe tener entre 10 y 255 caracteres explicativos.')
    }

    const idTipo = Number(datos.id_tipo_justificacion ?? datos.id_tipo_licencia ?? 4)

    if (!ES_ENTORNO_TEST) {
      const formData = new FormData()
      formData.append('id_personal', String(idPersonal))
      formData.append('id_tipo_justificacion', String(idTipo))
      formData.append('fecha_inicio', fechaInicio)
      formData.append('fecha_fin', fechaFin)
      formData.append('motivo', motivo)
      if (datos.archivo instanceof File) {
        formData.append('archivo', datos.archivo)
      }

      const resp = await apiClient.post('/justificaciones', formData)
      return new Justificacion(resp?.data || {})
    }

    await new Promise((resolve) => setTimeout(resolve, 150))
    const lista = cargarDatosTest()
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
      documento_adjunto:
        datos.archivo?.name || datos.documento_adjunto || `${tipo.codigo}_Respaldo_${Date.now()}.pdf`,
      tipo_documento: datos.tipo_documento || tipo.tipoDocumentoRequerido,
      estado: 'Pendiente',
      dictaminado_por: '',
      fecha_dictamen: '',
      observacion_dictamen: '',
    }

    lista.unshift(nuevoRegistro)
    guardarDatosTest(lista)

    const funcionario = await personalService.obtenerPorId(idPersonal)
    return new Justificacion({
      ...nuevoRegistro,
      funcionario,
      tipo_licencia: tipo,
    })
  },

  /**
   * Emite dictamen directivo (solo Directora — PATCH /api/justificaciones/:id/dictamen).
   */
  async dictaminar(idJustificacion, { decision, observacion, dictaminadoPor } = {}) {
    if (decision !== 'Aprobada' && decision !== 'Rechazada') {
      throw new Error('La resolución debe ser "Aprobada" o "Rechazada".')
    }
    if (decision === 'Rechazada' && (!observacion || observacion.trim().length < 5)) {
      throw new Error('Debe fundamentar el motivo del rechazo institucional (mínimo 5 caracteres).')
    }

    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.patch(`/justificaciones/${Number(idJustificacion)}/dictamen`, {
        decision,
        observacion: String(observacion || '').trim(),
      })
      return {
        justificacion: new Justificacion(resp?.data || {}),
        diasJustificadosEnAsistencia: Number(resp?.diasJustificadosEnAsistencia || 0),
        estadoLaboralActualizado: Boolean(resp?.estadoLaboralActualizado),
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 150))
    const lista = cargarDatosTest()
    const index = lista.findIndex((j) => Number(j.id_justificacion) === Number(idJustificacion))
    if (index === -1) {
      throw new Error('No se encontró la solicitud de justificación especificada.')
    }

    const ahora = new Date()
    const fechaHoraDictamen = `${this.getFechaHoyISO()} ${ahora.toTimeString().split(' ')[0]}`

    lista[index] = {
      ...lista[index],
      estado: decision,
      dictaminado_por: dictaminadoPor || 'Dirección Institucional',
      fecha_dictamen: fechaHoraDictamen,
      observacion_dictamen: observacion
        ? observacion.trim()
        : decision === 'Aprobada'
          ? 'Licencia autorizada por Dirección Institucional.'
          : '',
    }

    guardarDatosTest(lista)
    await this.sincronizarEstadosLaborales()

    const funcionario = await personalService.obtenerPorId(lista[index].id_personal)
    const tipo = TipoLicencia.obtenerPorId(lista[index].id_tipo_licencia)

    return {
      justificacion: new Justificacion({
        ...lista[index],
        funcionario,
        tipo_licencia: tipo,
      }),
      diasJustificadosEnAsistencia: 0,
      estadoLaboralActualizado: false,
    }
  },

  /**
   * Cancela una solicitud pendiente (PATCH /api/justificaciones/:id/cancelar).
   */
  async cancelar(idJustificacion) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.patch(`/justificaciones/${Number(idJustificacion)}/cancelar`)
      return new Justificacion(resp?.data || {})
    }

    await new Promise((resolve) => setTimeout(resolve, 100))
    const lista = cargarDatosTest()
    const index = lista.findIndex((j) => Number(j.id_justificacion) === Number(idJustificacion))
    if (index === -1) {
      throw new Error('No se encontró la solicitud.')
    }
    if (lista[index].estado !== 'Pendiente') {
      throw new Error('Solo se pueden cancelar solicitudes que aún estén en estado Pendiente.')
    }

    lista[index].estado = 'Cancelada'
    guardarDatosTest(lista)
    return true
  },

  /**
   * Descarga o previsualiza el archivo adjunto con autenticación JWT (GET /api/justificaciones/:id/adjunto).
   */
  async descargarAdjunto(idJustificacion, { descargar = false } = {}) {
    if (!ES_ENTORNO_TEST) {
      return apiClient.getBlob(`/justificaciones/${Number(idJustificacion)}/adjunto`, {
        query: descargar ? { download: '1' } : null,
      })
    }

    const blob = new Blob(['Documento de prueba'], { type: 'application/pdf' })
    return {
      blob,
      contentType: 'application/pdf',
      filename: `justificacion_${Number(idJustificacion)}.pdf`,
    }
  },

  /**
   * Sincroniza estados laborales en nómina según licencias aprobadas vigentes (POST /api/justificaciones/sincronizar).
   */
  async sincronizarEstadosLaborales(fecha = null) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.post(
        '/justificaciones/sincronizar',
        fecha ? { fecha } : {},
      )
      return Number(resp?.data?.totalModificados ?? 0)
    }

    const lista = cargarDatosTest()
    const hoy = this.getFechaHoyISO()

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
        await personalService.cambiarEstado(f.id_personal, 'Activo')
        modificados++
      }
    }

    return modificados
  },
}
