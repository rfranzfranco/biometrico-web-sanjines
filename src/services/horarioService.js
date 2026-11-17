import { Turno } from '../models/Turno.js'
import { DiaProgramacion } from '../models/DiaProgramacion.js'
import { personalService } from './personalService.js'
import {
  mockTurnos,
  mockAsignaciones,
  mockDiasSemana,
} from '../data/mockData.js'

const STORAGE_KEY_TURNOS = 'biocheck_turnos_data'
const STORAGE_KEY_ASIGNACIONES = 'biocheck_asignaciones_data'

const DIAS_SEMANA_ORDEN = mockDiasSemana

function cargarTurnosPersistidos() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY_TURNOS)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr) && arr.length > 0) return arr
      }
    }
  } catch (e) {
    console.error('Error al leer turnos en localStorage:', e)
  }
  return [...mockTurnos]
}

function cargarAsignacionesPersistidas() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY_ASIGNACIONES)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr)) return arr
      }
    }
  } catch (e) {
    console.error('Error al leer asignaciones en localStorage:', e)
  }
  return [...mockAsignaciones]
}

function guardarAsignacionesPersistidas(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_ASIGNACIONES, JSON.stringify(lista))
    }
  } catch (e) {
    console.error('Error al guardar asignaciones en localStorage:', e)
  }
}

export const horarioService = {
  /**
   * Obtiene la lista de turnos institucionales.
   */
  async listarTurnos() {
    await new Promise((resolve) => setTimeout(resolve, 40))
    const raw = cargarTurnosPersistidos()
    return raw.map((t) => new Turno(t))
  },

  /**
   * Obtiene toda la nómina institucional activa con su estado de programación semanal.
   */
  async listarPersonalPresentacion(gestion = 2026) {
    const [nomina] = await Promise.all([
      personalService.listar(),
      new Promise((resolve) => setTimeout(resolve, 60)),
    ])
    const asignaciones = cargarAsignacionesPersistidas()

    const lista = nomina.map((p) => {
      const asignacionesPersona = asignaciones.filter(
        (a) => a.id_personal === p.id_personal && a.vigencia_gestion === gestion && a.estado === 'Activo',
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
   * Obtiene la programación semanal de 5 días para un funcionario.
   */
  async obtenerProgramacionSemanal(idPersonal, gestion = 2026) {
    await new Promise((resolve) => setTimeout(resolve, 50))
    const asignaciones = cargarAsignacionesPersistidas()
    const asignacionesPersona = asignaciones.filter(
      (a) => a.id_personal === Number(idPersonal) && a.vigencia_gestion === gestion && a.estado === 'Activo',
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
      } else {
        // Día no laboral / libre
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
      }
    })
  },

  /**
   * Guarda de forma atómica la programación semanal del funcionario.
   */
  async guardarProgramacionSemanal(idPersonal, diasProgramados, gestion = 2026) {
    await new Promise((resolve) => setTimeout(resolve, 90))
    const asignaciones = cargarAsignacionesPersistidas()

    // Filtrar eliminando asignaciones anteriores de este funcionario en la gestión activa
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
    guardarAsignacionesPersistidas(consolidado)

    return {
      success: true,
      totalAsignados: nuevasAsignaciones.length,
    }
  },

  /**
   * Asignación Masiva: Aplica el esquema de días base a toda la nómina institucional activa.
   */
  async asignarHorarioMasivo(diasBase, gestion = 2026) {
    const [nomina] = await Promise.all([
      personalService.listar(),
      new Promise((resolve) => setTimeout(resolve, 120)),
    ])
    let nextId = 1
    const consolidado = []

    for (const funcionario of nomina) {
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

    guardarAsignacionesPersistidas(consolidado)
    return {
      success: true,
      totalAfectados: nomina.length,
    }
  },
}
