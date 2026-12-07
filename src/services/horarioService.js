import { Turno } from '../models/Turno.js'
import { DiaProgramacion } from '../models/DiaProgramacion.js'
import { personalService } from './personalService.js'
import { apiClient } from '../utils/apiClient.js'
import {
  mockTurnos,
  mockAsignaciones,
  mockDiasSemana,
} from '../data/mockData.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

const STORAGE_KEY_TURNOS = 'biocheck_turnos_data'
const STORAGE_KEY_ASIGNACIONES = 'biocheck_asignaciones_data'

const DIAS_SEMANA_ORDEN = mockDiasSemana

function cargarTurnosTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY_TURNOS)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr) && arr.length > 0) return arr
      }
    }
  } catch (e) {
    console.error('Error al leer turnos en entorno de prueba:', e)
  }
  return [...mockTurnos]
}

function guardarTurnosTest(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_TURNOS, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al guardar turnos en entorno de prueba:', e)
  }
}

function cargarAsignacionesTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY_ASIGNACIONES)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr)) return arr
      }
    }
  } catch (e) {
    console.error('Error al leer asignaciones en entorno de prueba:', e)
  }
  return [...mockAsignaciones]
}

function guardarAsignacionesTest(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_ASIGNACIONES, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al guardar asignaciones en entorno de prueba:', e)
  }
}

function serializarDiasParaApi(diasProgramados) {
  return (diasProgramados || []).map((dia) => ({
    diaSemana: dia.diaSemana,
    esLaboral: Boolean(dia.esLaboral),
    idTurno: Number(dia.idTurno || 1),
    horaEntrada: String(dia.horaEntrada || '08:00').slice(0, 5),
    horaSalida: String(dia.horaSalida || '12:30').slice(0, 5),
  }))
}

export const horarioService = {
  /**
   * Obtiene la lista de turnos institucionales (GET /api/turnos).
   */
  async listarTurnos() {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get('/turnos')
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((t) => new Turno(t))
    }

    await new Promise((resolve) => setTimeout(resolve, 40))
    const raw = cargarTurnosTest()
    return raw.map((t) => new Turno(t))
  },

  /**
   * Actualiza la tolerancia o nombre de un turno institucional (PUT /api/turnos/:id — solo Administrador).
   */
  async actualizarTurno(idTurno, { tolerancia_minutos, nombre_turno } = {}) {
    const id = Number(idTurno)
    const tol = Number(tolerancia_minutos)
    if (!Number.isInteger(tol) || tol < 0 || tol > 60) {
      throw new Error('La tolerancia debe ser un número entero entre 0 y 60 minutos.')
    }

    const payload = { tolerancia_minutos: tol }
    if (nombre_turno !== undefined && String(nombre_turno).trim()) {
      payload.nombre_turno = String(nombre_turno).trim()
    }

    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.put(`/turnos/${id}`, payload)
      return new Turno(resp?.data || { id_turno: id, ...payload })
    }

    await new Promise((resolve) => setTimeout(resolve, 40))
    const lista = cargarTurnosTest()
    const idx = lista.findIndex((t) => Number(t.id_turno) === id)
    if (idx === -1) {
      throw new Error('Turno institucional no encontrado.')
    }
    lista[idx] = {
      ...lista[idx],
      ...payload,
    }
    guardarTurnosTest(lista)
    return new Turno(lista[idx])
  },

  /**
   * Obtiene la nómina institucional activa con su estado de programación semanal (GET /api/horarios/nomina).
   */
  async listarPersonalPresentacion(gestion = 2026, filtros = {}) {
    if (!ES_ENTORNO_TEST) {
      const query = { gestion: Number(gestion) || 2026 }
      if (filtros.q && String(filtros.q).trim()) query.q = String(filtros.q).trim()
      if (filtros.estado && filtros.estado !== 'Todos') query.estado = filtros.estado

      const resp = await apiClient.get('/horarios/nomina', { query })
      return Array.isArray(resp?.data) ? resp.data : []
    }

    const [nomina] = await Promise.all([
      personalService.listar(),
      new Promise((resolve) => setTimeout(resolve, 60)),
    ])
    const asignaciones = cargarAsignacionesTest()

    const lista = nomina
      .filter((p) => !p.esBajaLogica())
      .map((p) => {
        const asignacionesPersona = asignaciones.filter(
          (a) =>
            a.id_personal === p.id_personal &&
            a.vigencia_gestion === gestion &&
            a.estado === 'Activo',
        )
        const tieneHorario = asignacionesPersona.length > 0
        const totalDiasLaborales = asignacionesPersona.length

        return {
          id_personal: p.id_personal,
          nombreCompleto: p.nombreCompleto,
          iniciales: p.iniciales,
          cargo: p.nombreCargo,
          tipo: p.esAdministrativo() ? 'Administrativo' : 'Docente',
          ci: p.ci,
          rda: p.rda,
          item: p.item,
          carga_horaria: p.carga_horaria,
          nivel: p.nivel,
          especialidad: p.especialidad,
          estado_laboral: p.estado_laboral,
          tieneHorario,
          totalDiasLaborales,
          estadoHorarioTexto: tieneHorario ? 'Asignado' : 'Pendiente',
        }
      })

    return lista.sort((a, b) => {
      if (a.tieneHorario !== b.tieneHorario) return a.tieneHorario ? -1 : 1
      return a.id_personal - b.id_personal
    })
  },

  /**
   * Obtiene los datos de presentación y horario de un único funcionario (RBAC Docente).
   * Evita llamar a GET /api/horarios/nomina cuando el rol es Docente.
   */
  async obtenerFuncionarioPresentacion(idPersonal, gestion = 2026) {
    const [persona, dias] = await Promise.all([
      personalService.obtenerPorId(Number(idPersonal)),
      this.obtenerProgramacionSemanal(Number(idPersonal), gestion),
    ])

    const totalDiasLaborales = dias.filter((d) => d.esLaboral).length
    const tieneHorario = totalDiasLaborales > 0

    const ficha = persona
      ? {
          id_personal: persona.id_personal,
          nombreCompleto: persona.nombreCompleto,
          iniciales: persona.iniciales,
          cargo: persona.nombreCargo,
          tipo: persona.esAdministrativo() ? 'Administrativo' : 'Docente',
          ci: persona.ci,
          rda: persona.rda,
          item: persona.item,
          carga_horaria: persona.carga_horaria,
          nivel: persona.nivel,
          especialidad: persona.especialidad,
          estado_laboral: persona.estado_laboral,
          tieneHorario,
          totalDiasLaborales,
          estadoHorarioTexto: tieneHorario ? 'Asignado' : 'Pendiente',
        }
      : null

    return { ficha, dias }
  },

  /**
   * Obtiene la programación semanal de un funcionario (GET /api/horarios/personal/:id).
   */
  async obtenerProgramacionSemanal(idPersonal, gestion = 2026) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.get(`/horarios/personal/${Number(idPersonal)}`, {
        query: { gestion: Number(gestion) || 2026 },
      })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((d) => new DiaProgramacion(d))
    }

    await new Promise((resolve) => setTimeout(resolve, 50))
    const asignaciones = cargarAsignacionesTest()
    const asignacionesPersona = asignaciones.filter(
      (a) =>
        a.id_personal === Number(idPersonal) &&
        a.vigencia_gestion === gestion &&
        a.estado === 'Activo',
    )

    const turnos = await this.listarTurnos()
    const turnoManana = turnos.find((t) => t.id_turno === 1) || new Turno()

    return DIAS_SEMANA_ORDEN.map((dia) => {
      const asig = asignacionesPersona.find(
        (a) => a.dia_semana.toLowerCase() === dia.toLowerCase(),
      )

      if (asig) {
        const turnoAsig = turnos.find((t) => t.id_turno === asig.id_turno) || turnoManana
        return new DiaProgramacion({
          diaSemana: dia,
          esLaboral: true,
          horaEntrada: asig.hora_entrada,
          horaSalida: asig.hora_salida,
          idTurno: turnoAsig.id_turno,
          nombreTurno: turnoAsig.nombre_turno,
          toleranciaMinutos: turnoAsig.tolerancia_minutos,
          idAsignacion: asig.id_asignacion,
          idHorario: asig.id_asignacion,
        })
      }

      return new DiaProgramacion({
        diaSemana: dia,
        esLaboral: false,
        horaEntrada: '08:00',
        horaSalida: '12:30',
        idTurno: turnoManana.id_turno,
        nombreTurno: turnoManana.nombre_turno,
        toleranciaMinutos: turnoManana.tolerancia_minutos,
        idAsignacion: null,
        idHorario: null,
      })
    })
  },

  /**
   * Guarda de forma atómica la programación semanal del funcionario (PUT /api/horarios/personal/:id).
   */
  async guardarProgramacionSemanal(idPersonal, diasProgramados, gestion = 2026) {
    if (!ES_ENTORNO_TEST) {
      const resp = await apiClient.put(`/horarios/personal/${Number(idPersonal)}`, {
        gestion: Number(gestion) || 2026,
        dias: serializarDiasParaApi(diasProgramados),
      })
      const diasActualizados = Array.isArray(resp?.data)
        ? resp.data.map((d) => new DiaProgramacion(d))
        : null
      return {
        success: true,
        totalAsignados: Number(resp?.totalAsignados || 0),
        dias: diasActualizados,
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 90))
    const asignaciones = cargarAsignacionesTest()

    const restantes = asignaciones.filter(
      (a) => !(a.id_personal === Number(idPersonal) && a.vigencia_gestion === gestion),
    )

    let nextId = asignaciones.reduce((max, a) => Math.max(max, a.id_asignacion || 0), 0) + 1

    const nuevasAsignaciones = []
    for (const dia of diasProgramados) {
      if (dia.esLaboral) {
        nuevasAsignaciones.push({
          id_asignacion: nextId++,
          id_personal: Number(idPersonal),
          dia_semana: dia.diaSemana,
          hora_entrada: dia.horaEntrada,
          horaSalida: dia.horaSalida,
          hora_salida: dia.horaSalida,
          id_turno: dia.idTurno || 1,
          vigencia_gestion: gestion,
          estado: 'Activo',
        })
      }
    }

    const consolidado = [...restantes, ...nuevasAsignaciones]
    guardarAsignacionesTest(consolidado)

    return {
      success: true,
      totalAsignados: nuevasAsignaciones.length,
    }
  },

  /**
   * Asignación Masiva: aplica el esquema semanal a toda la nómina activa (POST /api/horarios/masivo).
   */
  async asignarHorarioMasivo(diasBase, gestion = 2026, idsPersonal = null) {
    if (!ES_ENTORNO_TEST) {
      const payload = {
        gestion: Number(gestion) || 2026,
        dias: serializarDiasParaApi(diasBase),
      }
      if (Array.isArray(idsPersonal) && idsPersonal.length > 0) {
        payload.ids_personal = idsPersonal.map((id) => Number(id))
      }
      const resp = await apiClient.post('/horarios/masivo', payload)
      return {
        success: true,
        totalAfectados: Number(resp?.totalAfectados || 0),
        totalDiasLaborales: Number(resp?.totalDiasLaborales || 0),
      }
    }

    const [nomina] = await Promise.all([
      personalService.listar(),
      new Promise((resolve) => setTimeout(resolve, 120)),
    ])
    const activos = nomina.filter((f) => !f.esBajaLogica())
    let nextId = 1
    const consolidado = []

    for (const funcionario of activos) {
      for (const dia of diasBase) {
        if (dia.esLaboral) {
          consolidado.push({
            id_asignacion: nextId++,
            id_personal: funcionario.id_personal,
            dia_semana: dia.diaSemana,
            hora_entrada: dia.horaEntrada,
            hora_salida: dia.horaSalida,
            id_turno: dia.idTurno || 1,
            vigencia_gestion: gestion,
            estado: 'Activo',
          })
        }
      }
    }

    guardarAsignacionesTest(consolidado)
    return {
      success: true,
      totalAfectados: activos.length,
    }
  },
}
