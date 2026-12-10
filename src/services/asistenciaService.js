import { Asistencia } from '../models/Asistencia.js'
import { horarioService } from './horarioService.js'
import { personalService } from './personalService.js'
import { apiClient, ApiError } from '../utils/apiClient.js'
import { generarMockAsistencias } from '../data/mockData.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const STORAGE_KEY_ASISTENCIA = 'biocheck_asistencia_data'

/**
 * Obtiene la fecha de hoy en formato YYYY-MM-DD local.
 */
function getFechaHoyISO() {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Convierte un string de hora HH:mm o HH:mm:ss a minutos desde la medianoche.
 */
function horaAMinutos(horaStr) {
  if (!horaStr) return 0
  const partes = horaStr.split(':')
  const h = parseInt(partes[0], 10) || 0
  const m = parseInt(partes[1], 10) || 0
  return h * 60 + m
}

/**
 * Convierte minutos desde la medianoche a formato HH:mm.
 */
function minutosAHora(minutos) {
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Obtiene el nombre del día en español (Lunes, Martes, etc.) para una fecha dada.
 */
function getNombreDiaSemana(fechaISO) {
  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const d = new Date(`${fechaISO}T12:00:00`)
  return dias[d.getDay()]
}

function normalizarFuncionario(f) {
  if (!f) return null
  const nombreCompleto =
    f.nombreCompleto ||
    [f.nombres, f.apellido_paterno, f.apellido_materno].filter(Boolean).join(' ').trim()
  const nombreCargo = f.nombreCargo || f.nombre_cargo || f.cargo || 'Personal'
  return {
    ...f,
    nombreCompleto,
    nombreCargo,
  }
}

function cargarMarcacionesTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const datos = window.localStorage.getItem(STORAGE_KEY_ASISTENCIA)
      if (datos) {
        const arr = JSON.parse(datos)
        if (Array.isArray(arr) && arr.length > 0) {
          return arr
        }
      }
    }
  } catch (err) {
    console.error('Error al leer asistencias en entorno de prueba:', err)
  }
  const iniciales = generarMockAsistencias()
  guardarMarcacionesTest(iniciales)
  return iniciales
}

function guardarMarcacionesTest(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_ASISTENCIA, JSON.stringify(lista))
    }
  } catch (err) {
    console.error('Error al guardar asistencias en entorno de prueba:', err)
  }
}

export const asistenciaService = {
  getFechaHoyISO,
  getNombreDiaSemana,

  /**
   * Obtiene la lista de asistencias (GET /api/asistencias), opcionalmente filtrada por fecha.
   */
  async listarMarcaciones(fechaOpcional = null, filtros = {}) {
    if (!ES_ENTORNO_TEST) {
      const query = { limit: Number(filtros.limit) || 500 }
      if (fechaOpcional) query.fecha = fechaOpcional
      if (filtros.desde) query.desde = filtros.desde
      if (filtros.hasta) query.hasta = filtros.hasta
      if (filtros.id_personal) query.id_personal = Number(filtros.id_personal)
      if (filtros.estado && filtros.estado !== 'Todos') query.estado = filtros.estado
      if (filtros.tipo_marca && filtros.tipo_marca !== 'Todos') query.tipo_marca = filtros.tipo_marca

      const resp = await apiClient.get('/asistencias', { query })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((item) => new Asistencia(item))
    }

    await new Promise((resolve) => setTimeout(resolve, 40))
    const raw = cargarMarcacionesTest()
    let personalMap = null
    if (raw.some((a) => !a.nombre_funcionario || !a.cargo || !a.ci)) {
      const personal = await personalService.listar()
      personalMap = new Map(personal.map((p) => [p.id_personal, p]))
    }
    const lista = raw.map((a) => {
      if (personalMap && (!a.nombre_funcionario || !a.cargo || !a.ci)) {
        const persona = personalMap.get(Number(a.id_personal))
        if (persona) {
          return new Asistencia({
            ...a,
            nombre_funcionario: a.nombre_funcionario || persona.nombreCompleto,
            ci: a.ci || persona.ci,
            cargo: a.cargo || persona.nombreCargo,
            especialidad: a.especialidad || persona.especialidad,
            item: a.item ?? persona.item,
          })
        }
      }
      return new Asistencia(a)
    })
    if (!fechaOpcional) return lista
    return lista.filter((a) => a.fecha === fechaOpcional)
  },

  /**
   * Evalúa las reglas de horario y tolerancia (usado en entorno de pruebas unitarias).
   */
  async validarVentanaHorario(idPersonal, fechaISO, horaStr) {
    const diaSemana = getNombreDiaSemana(fechaISO)
    const programacion = await horarioService.obtenerProgramacionSemanal(idPersonal)
    const diaHorario = programacion.find(
      (d) => d.diaSemana.toLowerCase() === diaSemana.toLowerCase(),
    )

    if (!diaHorario || !diaHorario.esLaboral) {
      return {
        esValido: false,
        motivoRechazo: `Acceso denegado: El funcionario no tiene programación laboral registrada para el día ${diaSemana}.`,
        tipoMarca: 'Rechazado',
      }
    }

    const marcacionesFecha = await this.listarMarcaciones(fechaISO)
    const marcacionesPersona = marcacionesFecha.filter((a) => a.id_personal === Number(idPersonal))

    const entradaExistente = marcacionesPersona.find((a) => a.esEntrada)
    const salidaExistente = marcacionesPersona.find((a) => a.esSalida)

    if (entradaExistente && salidaExistente) {
      return {
        esValido: false,
        motivoRechazo: `Jornada completada: Ya registró su Entrada (${entradaExistente.horaFormateada}) y Salida (${salidaExistente.horaFormateada}) para esta fecha.`,
        tipoMarca: 'Completado',
      }
    }

    const minActual = horaAMinutos(horaStr)
    const minEntradaOficial = horaAMinutos(diaHorario.horaEntrada)
    const minSalidaOficial = horaAMinutos(diaHorario.horaSalida)

    const ventanaEntradaInicio = minEntradaOficial - 30
    const ventanaEntradaFin = minEntradaOficial + 60
    const ventanaSalidaInicio = minSalidaOficial - 20

    if (entradaExistente) {
      if (minActual <= ventanaEntradaFin) {
        return {
          esValido: false,
          motivoRechazo: `Entrada ya registrada a las ${entradaExistente.horaFormateada} (${entradaExistente.estado_asistencia}). No se permite duplicar la marcación de entrada en la misma fecha.`,
          tipoMarca: 'Entrada Duplicada',
        }
      }

      if (minActual < ventanaSalidaInicio) {
        return {
          esValido: false,
          motivoRechazo: `Marcación bloqueada: El funcionario ya ingresó y se encuentra en jornada de clases o recreo escolar. La salida se habilita a partir de las ${minutosAHora(ventanaSalidaInicio)}.`,
          tipoMarca: 'Bloqueo Horario',
        }
      }

      return {
        esValido: true,
        motivoRechazo: null,
        tipoMarca: 'Salida',
        diaHorario,
      }
    }

    if (minActual < ventanaEntradaInicio) {
      return {
        esValido: false,
        motivoRechazo: `Marcación anticipada: La ventana de ingreso institucional se habilita a partir de las ${minutosAHora(ventanaEntradaInicio)} (oficial: ${diaHorario.horaEntrada}).`,
        tipoMarca: 'Anticipado',
      }
    }

    return {
      esValido: true,
      motivoRechazo: null,
      tipoMarca: 'Entrada',
      diaHorario,
    }
  },

  /**
   * Registra una marcación de asistencia (POST /api/asistencias/marcar).
   * En modo real, omitir fechaISO/horaStr usa la fecha y hora oficial de Bolivia del servidor.
   */
  async registrarAsistencia({
    idPersonal,
    fechaISO = null,
    horaStr = null,
    observaciones = '',
  }) {
    if (!ES_ENTORNO_TEST) {
      const payload = { id_personal: Number(idPersonal) }
      if (fechaISO) payload.fecha = fechaISO
      if (horaStr) payload.hora = horaStr
      if (observaciones) payload.observaciones = observaciones

      try {
        const resp = await apiClient.post('/asistencias/marcar', payload)
        return {
          success: true,
          esRechazado: false,
          asistencia: new Asistencia(resp?.asistencia || resp?.data || {}),
          funcionario: normalizarFuncionario(resp?.funcionario),
        }
      } catch (err) {
        if (err instanceof ApiError && err.data?.esRechazado) {
          return {
            success: false,
            esRechazado: true,
            tipoMarca: err.data.tipoMarca || 'Rechazado',
            motivoRechazo: err.data.motivoRechazo || err.message,
            funcionario: normalizarFuncionario(err.data.funcionario),
          }
        }
        throw err
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 60))
    const fechaEval = fechaISO || getFechaHoyISO()

    let horaMarcada = horaStr
    if (!horaMarcada) {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const ss = String(now.getSeconds()).padStart(2, '0')
      horaMarcada = `${hh}:${mm}:${ss}`
    } else if (horaMarcada.length === 5) {
      horaMarcada = `${horaMarcada}:00`
    }

    const funcionarios = await personalService.listar()
    const funcionario = funcionarios.find((p) => p.id_personal === Number(idPersonal))
    if (!funcionario) {
      throw new Error('El funcionario seleccionado no existe en la nómina escolar.')
    }

    const validacion = await this.validarVentanaHorario(idPersonal, fechaEval, horaMarcada)
    if (!validacion.esValido) {
      return {
        success: false,
        esRechazado: true,
        tipoMarca: validacion.tipoMarca,
        motivoRechazo: validacion.motivoRechazo,
        funcionario,
      }
    }

    const { tipoMarca, diaHorario } = validacion
    const minMarcado = horaAMinutos(horaMarcada)
    let estadoAsistencia
    let minutosAtraso
    let obsTexto

    if (tipoMarca === 'Entrada') {
      const minEntradaOficial = horaAMinutos(diaHorario.horaEntrada)
      const tolerancia = Number(diaHorario.toleranciaMinutos ?? 5)
      const limiteTolerancia = minEntradaOficial + tolerancia

      if (minMarcado <= minEntradaOficial) {
        estadoAsistencia = 'Puntual'
        minutosAtraso = 0
        obsTexto = `Ingreso puntual reglamentario (${diaHorario.horaEntrada})`
      } else if (minMarcado <= limiteTolerancia) {
        const diffMin = minMarcado - minEntradaOficial
        estadoAsistencia = 'Puntual'
        minutosAtraso = 0
        obsTexto = `Ingreso puntual dentro de tolerancia (+${diffMin} min, límite: ${tolerancia} min)`
      } else {
        estadoAsistencia = 'Atraso'
        minutosAtraso = minMarcado - limiteTolerancia
        obsTexto = `Atraso de ${minutosAtraso} min (contado tras ${tolerancia} min de tolerancia reglamentaria)`
      }
    } else {
      estadoAsistencia = 'Puntual'
      minutosAtraso = 0
      const minSalidaOficial = horaAMinutos(diaHorario.horaSalida)
      if (minMarcado < minSalidaOficial) {
        const minAntes = minSalidaOficial - minMarcado
        obsTexto = `Salida antes de hora oficial (${diaHorario.horaSalida}, ${minAntes} min antes)`
      } else {
        obsTexto = `Salida regular de jornada escolar (${diaHorario.horaSalida})`
      }
    }

    const lista = cargarMarcacionesTest()
    const nextId = lista.reduce((max, a) => Math.max(max, a.id_asistencia || 0), 0) + 1

    const nuevoRegistroRaw = {
      id_asistencia: nextId,
      id_personal: funcionario.id_personal,
      id_horario: diaHorario ? diaHorario.idHorario : null,
      fecha: fechaEval,
      hora_marcada: horaMarcada,
      tipo_marca: tipoMarca,
      minutos_atraso: minutosAtraso,
      estado_asistencia: estadoAsistencia,
      observaciones: obsTexto,
      nombre_funcionario: funcionario.nombreCompleto,
      ci: funcionario.ci,
      cargo: funcionario.nombreCargo,
      especialidad: funcionario.especialidad || '',
      item: funcionario.item || null,
    }

    lista.unshift(nuevoRegistroRaw)
    guardarMarcacionesTest(lista)

    return {
      success: true,
      esRechazado: false,
      asistencia: new Asistencia(nuevoRegistroRaw),
      funcionario,
    }
  },

  /**
   * Consolida las marcaciones de un día en una fila por funcionario (GET /api/asistencias/consolidadas).
   */
  async obtenerJornadasConsolidadas(fechaISO = getFechaHoyISO(), filtros = {}) {
    if (!ES_ENTORNO_TEST) {
      const query = { fecha: fechaISO || getFechaHoyISO() }
      if (filtros.q) query.q = filtros.q
      if (filtros.estado && filtros.estado !== 'Todos') query.estado = filtros.estado
      const resp = await apiClient.get('/asistencias/consolidadas', { query })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((j) => ({
        ...j,
        entrada: j.entrada ? new Asistencia(j.entrada) : null,
        salida: j.salida ? new Asistencia(j.salida) : null,
      }))
    }

    const marcaciones = await this.listarMarcaciones(fechaISO)
    const mapa = new Map()

    for (const m of marcaciones) {
      if (!mapa.has(m.id_personal)) {
        mapa.set(m.id_personal, {
          id_personal: m.id_personal,
          fecha: m.fecha,
          nombre_funcionario: m.nombre_funcionario,
          ci: m.ci,
          cargo: m.cargo,
          especialidad: m.especialidad,
          item: m.item,
          entrada: null,
          salida: null,
        })
      }
      const j = mapa.get(m.id_personal)
      if (m.esEntrada && !j.entrada) {
        j.entrada = m
      } else if (m.esSalida && !j.salida) {
        j.salida = m
      }
    }

    return Array.from(mapa.values())
  },

  /**
   * Obtiene métricas estadísticas de la jornada especificada (GET /api/asistencias/metricas).
   */
  async obtenerMetricasJornada(fechaISO = getFechaHoyISO()) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get('/asistencias/metricas', {
        query: { fecha: fechaISO || getFechaHoyISO() },
      })
      return (
        resp?.data || {
          totalJornadas: 0,
          totalPuntuales: 0,
          totalTolerancia: 0,
          totalAtrasos: 0,
          totalAtrasosYTolerancia: 0,
          totalSalidas: 0,
          totalPersonalProgramado: 0,
          porcentajePuntualidad: 0,
        }
      )
    }

    const marcaciones = await this.listarMarcaciones(fechaISO)
    const entradas = marcaciones.filter((m) => m.esEntrada)
    const salidas = marcaciones.filter((m) => m.esSalida)

    const puntuales = entradas.filter((m) => m.esPuntual).length
    const atrasos = entradas.filter((m) => m.esAtraso || m.esTolerancia).length

    return {
      totalJornadas: entradas.length,
      totalPuntuales: puntuales,
      totalAtrasos: atrasos,
      totalSalidas: salidas.length,
    }
  },

  /**
   * Obtiene el resumen consolidado para el tablero de Inicio (GET /api/asistencias/resumen-inicio).
   * En modo test calcula la misma estructura desde los servicios de respaldo locales.
   */
  async obtenerResumenInicio(fechaOpcional = null, { esDocente = false, idPersonal = null } = {}) {
    if (!ES_ENTORNO_TEST) {
      const query = {}
      if (fechaOpcional) query.fecha = fechaOpcional
      const resp = await apiClient.get('/asistencias/resumen-inicio', { query })
      return resp?.data || null
    }

    const fecha = fechaOpcional || getFechaHoyISO()
    const diaSemana = getNombreDiaSemana(fecha)
    const esFinDeSemana = diaSemana === 'Sábado' || diaSemana === 'Domingo'
    const gestion = Number(fecha.slice(0, 4))
    const mes = Number(fecha.slice(5, 7))
    const [{ justificacionService }, { reporteService }] = await Promise.all([
      import('./justificacionService.js'),
      import('./reporteService.js'),
    ])

    const turnos = await horarioService.listarTurnos()
    const turnoManana = turnos.find((t) => t.esManana?.()) || turnos[0]
    const turno = {
      id_turno: turnoManana?.id_turno ?? 1,
      nombre_turno: turnoManana?.nombre_turno || 'Mañana',
      hora_entrada: '08:00',
      hora_salida: '12:30',
      tolerancia_minutos: Number(turnoManana?.tolerancia_minutos ?? 5),
    }

    const [marcacionesHoy, todasJustificaciones] = await Promise.all([
      this.listarMarcaciones(fecha),
      justificacionService.listarTodas(),
    ])

    if (esDocente) {
      const idObjetivo = Number(idPersonal || 2)
      const [programacion, extracto] = await Promise.all([
        horarioService.obtenerProgramacionSemanal(idObjetivo, gestion),
        reporteService.obtenerExtractoDetallado(idObjetivo, mes, gestion),
      ])
      const horHoy = programacion.find(
        (d) => d.diaSemana.toLowerCase() === diaSemana.toLowerCase() && d.esLaboral,
      )
      const marcasPropiasHoy = marcacionesHoy.filter((m) => Number(m.id_personal) === idObjetivo)
      const entradaHoy = marcasPropiasHoy.find((m) => m.esEntrada) || null
      const salidaHoy = marcasPropiasHoy.find((m) => m.esSalida) || null
      const justPropias = todasJustificaciones.filter((j) => Number(j.id_personal) === idObjetivo)
      const licHoy = justPropias.find(
        (j) => j.esAprobada && j.fecha_inicio <= fecha && fecha <= j.fecha_fin,
      )

      let estadoHoy = 'Sin programación hoy'
      if (licHoy) estadoHoy = 'En Licencia'
      else if (entradaHoy) estadoHoy = entradaHoy.estado_asistencia
      else if (horHoy) estadoHoy = 'Pendiente'

      const registros = extracto.registros || []
      const puntuales = registros.filter(
        (r) => r.estado === 'Puntual' || r.estado === 'Tolerancia',
      ).length
      const atrasos = registros.filter((r) => r.estado === 'Atraso').length
      const licencias = registros.filter((r) => r.estado === 'Licencia').length
      const faltas = registros.filter((r) => r.estado === 'Falta').length

      return {
        modo: 'docente',
        fecha,
        diaSemana,
        esDiaHabil: !esFinDeSemana && Boolean(horHoy),
        turno,
        miHorarioHoy: horHoy
          ? {
              esLaboral: true,
              horaEntrada: horHoy.horaEntrada,
              horaSalida: horHoy.horaSalida,
              nombreTurno: horHoy.nombreTurno || turno.nombre_turno,
              toleranciaMinutos: horHoy.toleranciaMinutos ?? turno.tolerancia_minutos,
            }
          : { esLaboral: false },
        miJornadaHoy: {
          estadoHoy,
          entrada: entradaHoy
            ? {
                hora: entradaHoy.horaFormateada,
                estado: entradaHoy.estado_asistencia,
                minutosAtraso: entradaHoy.minutos_atraso,
              }
            : null,
          salida: salidaHoy
            ? { hora: salidaHoy.horaFormateada, estado: salidaHoy.estado_asistencia }
            : null,
          licenciaHoy: licHoy || null,
        },
        miResumenMes: {
          mes,
          nombreMes: extracto.mes || 'Mes Actual',
          gestion,
          diasProgramados: registros.length,
          diasAsistidos: extracto.diasTrabajados || 0,
          puntuales,
          atrasos,
          minutosAtraso: extracto.minutosAtraso || 0,
          licencias,
          faltas,
          porcentaje: extracto.porcentaje ?? 100,
        },
        misJustificaciones: {
          total: justPropias.length,
          pendientes: justPropias.filter((j) => j.esPendiente).length,
          aprobadas: justPropias.filter((j) => j.esAprobada).length,
          rechazadas: justPropias.filter((j) => j.esRechazada).length,
          recientes: justPropias.slice(0, 6).map((j) => ({
            id_justificacion: j.id_justificacion,
            tipo_licencia: j.tipo_licencia?.nombre || 'Licencia',
            fecha_inicio: j.fecha_inicio,
            fecha_fin: j.fecha_fin,
            dias_solicitados: j.dias_solicitados,
            estado: j.estado,
            motivo: j.motivo,
          })),
        },
        misUltimasMarcaciones: marcasPropiasHoy.slice(0, 6).map((m) => ({
          id_asistencia: m.id_asistencia,
          fecha: m.fecha,
          hora: m.horaFormateada,
          tipo_marca: m.tipo_marca,
          estado_asistencia: m.estado_asistencia,
          minutos_atraso: m.minutos_atraso,
        })),
      }
    }

    const [personal, nominaHorarios] = await Promise.all([
      personalService.listar(),
      horarioService.listarPersonalPresentacion(gestion),
    ])

    const vigentes = personal.filter((p) => !p.esBajaLogica())
    const asignados = nominaHorarios.filter((h) => h.tieneHorario)
    const programados = esFinDeSemana
      ? []
      : asignados.map((h) => {
          const pers = vigentes.find((p) => p.id_personal === h.id_personal)
          return {
            id_personal: h.id_personal,
            nombreCompleto: h.nombreCompleto,
            iniciales: h.iniciales,
            ci: h.ci,
            cargo: h.cargo,
            estado_laboral: h.estado_laboral,
            hora_entrada_oficial: '08:00',
            hora_salida_oficial: '12:30',
            tiene_huella: Boolean(pers?.tiene_huella),
          }
        })

    const entradasHoy = marcacionesHoy.filter((m) => m.esEntrada)
    const salidasHoy = marcacionesHoy.filter((m) => m.esSalida)
    const asistieronIds = new Set(entradasHoy.map((m) => m.id_personal))
    const puntualesHoy = entradasHoy.filter((m) => m.esPuntual || m.esTolerancia).length
    const atrasosHoy = entradasHoy.filter((m) => m.esAtraso).length

    const licenciasVigentesHoy = todasJustificaciones
      .filter((j) => j.esAprobada && j.fecha_inicio <= fecha && fecha <= j.fecha_fin)
      .map((j) => ({
        id_justificacion: j.id_justificacion,
        id_personal: j.id_personal,
        nombreCompleto: j.funcionario?.nombreCompleto || 'Funcionario',
        iniciales: j.funcionario?.iniciales || 'FS',
        cargo: j.funcionario?.nombreCargo || 'Personal',
        tipo_licencia: j.tipo_licencia?.nombre || 'Licencia',
        fecha_inicio: j.fecha_inicio,
        fecha_fin: j.fecha_fin,
        dias_solicitados: j.dias_solicitados,
      }))

    const licIds = new Set(licenciasVigentesHoy.map((l) => l.id_personal))
    const pendientesPorMarcar = programados.filter(
      (p) => !asistieronIds.has(p.id_personal) && !licIds.has(p.id_personal) && p.estado_laboral !== 'Licencia',
    )

    const justPendientes = todasJustificaciones
      .filter((j) => j.esPendiente)
      .slice(0, 6)
      .map((j) => ({
        id_justificacion: j.id_justificacion,
        id_personal: j.id_personal,
        nombreCompleto: j.funcionario?.nombreCompleto || 'Funcionario',
        iniciales: j.funcionario?.iniciales || 'FS',
        cargo: j.funcionario?.nombreCargo || 'Personal',
        tipo_licencia: j.tipo_licencia?.nombre || 'Licencia',
        fecha_inicio: j.fecha_inicio,
        fecha_fin: j.fecha_fin,
        dias_solicitados: j.dias_solicitados,
        estado: j.estado,
      }))

    const esperadosEfectivos = Math.max(0, programados.length - licIds.size)
    const asistieronHoy = puntualesHoy + atrasosHoy
    const porcentajeAsistencia =
      esperadosEfectivos > 0 ? Math.min(100, Math.round((asistieronHoy / esperadosEfectivos) * 100)) : 0

    return {
      modo: 'institucional',
      fecha,
      diaSemana,
      esDiaHabil: !esFinDeSemana && programados.length > 0,
      turno,
      resumenHoy: {
        programadosHoy: programados.length,
        esperadosEfectivos,
        asistieronHoy,
        puntualesHoy,
        atrasosHoy,
        salidasHoy: salidasHoy.length,
        enLicenciaHoy: licenciasVigentesHoy.length,
        faltanMarcarHoy: pendientesPorMarcar.length,
        porcentajeAsistencia,
      },
      justificaciones: {
        pendientes: justPendientes.length,
        aprobadasVigentesHoy: licenciasVigentesHoy.length,
        solicitadasMes: todasJustificaciones.length,
        rechazadasMes: todasJustificaciones.filter((j) => j.esRechazada).length,
        total: todasJustificaciones.length,
      },
      plantel: {
        totalVigentes: vigentes.length,
        totalActivos: vigentes.filter((p) => p.estaActivo()).length,
        totalEnLicencia: vigentes.filter((p) => p.estado_laboral === 'Licencia').length,
        conHuella: vigentes.filter((p) => p.tiene_huella).length,
        sinHuella: vigentes.filter((p) => !p.tiene_huella).length,
        conHorario: asignados.length,
        sinHorario: Math.max(0, vigentes.length - asignados.length),
      },
      serieUltimosDias: [
        { fecha, diaSemana, etiqueta: `${diaSemana.slice(0, 3)} ${fecha.slice(8)}`, programados: programados.length, puntuales: puntualesHoy, atrasos: atrasosHoy, licencias: licenciasVigentesHoy.length, sinRegistro: pendientesPorMarcar.length },
      ],
      listasOperativas: {
        pendientesPorMarcar,
        enLicenciaHoy: licenciasVigentesHoy,
        justificacionesPendientes: justPendientes,
        ultimasMarcacionesHoy: marcacionesHoy.slice(0, 6).map((m) => ({
          id_asistencia: m.id_asistencia,
          id_personal: m.id_personal,
          nombre_funcionario: m.nombre_funcionario,
          iniciales: m.iniciales,
          cargo: m.cargo,
          fecha: m.fecha,
          hora: m.horaFormateada,
          tipo_marca: m.tipo_marca,
          estado_asistencia: m.estado_asistencia,
          minutos_atraso: m.minutos_atraso,
        })),
      },
    }
  },
}
