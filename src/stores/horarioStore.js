import { defineStore } from 'pinia'
import { horarioService } from '../services/horarioService.js'

export const useHorarioStore = defineStore('horario', {
  state: () => ({
    turnos: [],
    turnoSeleccionadoId: 1,
    gestionActual: 2026,
    personalList: [],
    funcionarioSeleccionado: null,
    programacionSemanal: [],
    horarioOriginal: [],
    duracionRecreo: '15 minutos (10:00 - 10:15)',
    filtroTexto: '',
    filtroEstado: 'Todos', // 'Todos' | 'Asignados' | 'Pendientes'
    isLoading: false,
    isSaving: false,
    errorMessage: '',
  }),

  getters: {
    personalFiltrado: (state) => {
      let lista = [...state.personalList]

      if (state.filtroTexto.trim()) {
        const q = state.filtroTexto.toLowerCase().trim()
        lista = lista.filter(
          (p) =>
            p.nombreCompleto.toLowerCase().includes(q) ||
            p.cargo.toLowerCase().includes(q) ||
            p.ci.includes(q) ||
            p.rda.includes(q),
        )
      }

      if (state.filtroEstado === 'Asignados') {
        lista = lista.filter((p) => p.tieneHorario)
      } else if (state.filtroEstado === 'Pendientes') {
        lista = lista.filter((p) => !p.tieneHorario)
      }

      return lista
    },

    totalPersonal: (state) => state.personalList.length,
    totalAsignados: (state) => state.personalList.filter((p) => p.tieneHorario).length,
    totalPendientes: (state) => state.personalList.filter((p) => !p.tieneHorario).length,

    esModificacion: (state) => {
      return state.horarioOriginal.some((d) => d.esLaboral)
    },

    hayIncongruencias: (state) => {
      return state.programacionSemanal.some((d) => d.tieneIncongruencia)
    },

    cambiosDetectados: (state) => {
      const diffs = []
      for (const actual of state.programacionSemanal) {
        const orig = state.horarioOriginal.find((d) => d.diaSemana === actual.diaSemana)
        if (!orig) continue

        if (orig.esLaboral !== actual.esLaboral) {
          if (actual.esLaboral) {
            diffs.push(`${actual.diaSemana}: Libre ➔ Laboral (${actual.horaEntrada} a ${actual.horaSalida})`)
          } else {
            diffs.push(`${actual.diaSemana}: Laboral (${orig.horaEntrada} a ${orig.horaSalida}) ➔ Libre`)
          }
        } else if (actual.esLaboral) {
          if (orig.horaEntrada !== actual.horaEntrada || orig.horaSalida !== actual.horaSalida) {
            diffs.push(`${actual.diaSemana}: ${orig.horaEntrada}-${orig.horaSalida} ➔ ${actual.horaEntrada}-${actual.horaSalida}`)
          }
        }
      }
      return diffs
    },
  },

  actions: {
    async inicializar(idPersonalForzado = null) {
      this.isLoading = true
      this.errorMessage = ''
      try {
        this.turnos = await horarioService.listarTurnos()
        this.personalList = await horarioService.listarPersonalPresentacion(this.gestionActual)

        if (idPersonalForzado) {
          const encontrado = this.personalList.find((p) => p.id_personal === Number(idPersonalForzado))
          this.funcionarioSeleccionado = encontrado || this.personalList[0] || null
        } else if (this.funcionarioSeleccionado) {
          const reinc = this.personalList.find((p) => p.id_personal === this.funcionarioSeleccionado.id_personal)
          this.funcionarioSeleccionado = reinc || this.personalList[0] || null
        } else {
          this.funcionarioSeleccionado = this.personalList[0] || null
        }

        if (this.funcionarioSeleccionado) {
          await this.cargarHorarioFuncionario(this.funcionarioSeleccionado.id_personal)
        }
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar los datos de horarios.'
      } finally {
        this.isLoading = false
      }
    },

    async seleccionarFuncionario(idPersonal) {
      const funcionario = this.personalList.find((p) => p.id_personal === Number(idPersonal))
      if (!funcionario) return
      this.funcionarioSeleccionado = funcionario
      await this.cargarHorarioFuncionario(idPersonal)
    },

    async cargarHorarioFuncionario(idPersonal) {
      try {
        const dias = await horarioService.obtenerProgramacionSemanal(idPersonal, this.gestionActual)
        this.programacionSemanal = dias
        this.horarioOriginal = dias.map((d) => d.clonar())
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar el horario semanal del funcionario.'
      }
    },

    cambiarTurnoGlobal(idTurno) {
      const turno = this.turnos.find((t) => t.id_turno === Number(idTurno))
      if (!turno) return
      this.turnoSeleccionadoId = turno.id_turno
      for (const dia of this.programacionSemanal) {
        dia.idTurno = turno.id_turno
        dia.nombreTurno = turno.nombre_turno
        dia.toleranciaMinutos = turno.tolerancia_minutos
        if (turno.esTarde() && dia.esLaboral) {
          dia.horaEntrada = '13:30'
          dia.horaSalida = '18:00'
        } else if (turno.esManana() && dia.esLaboral) {
          dia.horaEntrada = '08:00'
          dia.horaSalida = '12:30'
        }
      }
    },

    aplicarJornadaCompletaSemanal() {
      const turno = this.turnos.find((t) => t.id_turno === this.turnoSeleccionadoId)
      const entrada = turno?.esTarde() ? '13:30' : '08:00'
      const salida = turno?.esTarde() ? '18:00' : '12:30'

      for (const dia of this.programacionSemanal) {
        dia.esLaboral = true
        dia.horaEntrada = entrada
        dia.horaSalida = salida
      }
    },

    copiarLunesATodaLaSemana() {
      const lunes = this.programacionSemanal.find((d) => d.diaSemana === 'Lunes')
      if (!lunes) return

      for (const dia of this.programacionSemanal) {
        if (dia.diaSemana !== 'Lunes') {
          dia.esLaboral = lunes.esLaboral
          dia.horaEntrada = lunes.horaEntrada
          dia.horaSalida = lunes.horaSalida
          dia.idTurno = lunes.idTurno
          dia.nombreTurno = lunes.nombreTurno
          dia.toleranciaMinutos = lunes.toleranciaMinutos
        }
      }
    },

    marcarTodoLibre() {
      for (const dia of this.programacionSemanal) {
        dia.esLaboral = false
      }
    },

    aplicarBloque(index, horaEntrada, horaSalida) {
      if (this.programacionSemanal[index]) {
        this.programacionSemanal[index].esLaboral = true
        this.programacionSemanal[index].horaEntrada = horaEntrada
        this.programacionSemanal[index].horaSalida = horaSalida
      }
    },

    async guardarHorario() {
      if (!this.funcionarioSeleccionado) return { success: false, error: 'No hay funcionario seleccionado.' }
      if (this.hayIncongruencias) return { success: false, error: 'Existen incongruencias horarias en la matriz.' }

      this.isSaving = true
      try {
        const res = await horarioService.guardarProgramacionSemanal(
          this.funcionarioSeleccionado.id_personal,
          this.programacionSemanal,
          this.gestionActual,
        )

        // Refrescar lista de funcionarios
        this.personalList = await horarioService.listarPersonalPresentacion(this.gestionActual)
        this.horarioOriginal = this.programacionSemanal.map((d) => d.clonar())
        return res
      } catch (err) {
        return { success: false, error: err.message || 'Error al guardar el horario.' }
      } finally {
        this.isSaving = false
      }
    },

    async asignarMasivo() {
      if (this.hayIncongruencias) return { success: false, error: 'Existen incongruencias horarias en la matriz.' }

      this.isSaving = true
      try {
        const res = await horarioService.asignarHorarioMasivo(
          this.programacionSemanal,
          this.gestionActual,
        )

        // Refrescar lista de funcionarios
        this.personalList = await horarioService.listarPersonalPresentacion(this.gestionActual)
        this.horarioOriginal = this.programacionSemanal.map((d) => d.clonar())
        return res
      } catch (err) {
        return { success: false, error: err.message || 'Error al ejecutar la asignación masiva.' }
      } finally {
        this.isSaving = false
      }
    },
  },
})
