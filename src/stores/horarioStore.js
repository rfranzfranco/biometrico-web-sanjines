// ViewModel de programación semanal y tolerancia de turnos (solo lectura para Directora y Docente).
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
    turnoActual: (state) => {
      return (
        state.turnos.find((t) => Number(t.id_turno) === Number(state.turnoSeleccionadoId)) ||
        state.turnos[0] ||
        null
      )
    },

    personalFiltrado: (state) => {
      let lista = [...state.personalList]

      if (state.filtroTexto.trim()) {
        const q = state.filtroTexto.toLowerCase().trim()
        lista = lista.filter(
          (p) =>
            p.nombreCompleto.toLowerCase().includes(q) ||
            p.cargo.toLowerCase().includes(q) ||
            String(p.ci || '').toLowerCase().includes(q) ||
            String(p.rda || '').toLowerCase().includes(q),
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
          const cambioHorario =
            orig.horaEntrada !== actual.horaEntrada || orig.horaSalida !== actual.horaSalida
          const cambioTurno = Number(orig.idTurno) !== Number(actual.idTurno)
          if (cambioHorario || cambioTurno) {
            diffs.push(
              `${actual.diaSemana}: ${orig.horaEntrada}-${orig.horaSalida} (${orig.nombreTurno}) ➔ ${actual.horaEntrada}-${actual.horaSalida} (${actual.nombreTurno})`,
            )
          }
        }
      }
      return diffs
    },
  },

  actions: {
    sincronizarTurnoDesdeDias(dias) {
      const diaLaboral = (dias || []).find((d) => d.esLaboral && d.idTurno)
      if (diaLaboral) {
        this.turnoSeleccionadoId = Number(diaLaboral.idTurno)
      } else if (this.turnos.length > 0) {
        this.turnoSeleccionadoId = Number(this.turnos[0].id_turno)
      }
    },

    async inicializar(idPersonalForzado = null, { soloPropio = false } = {}) {
      this.isLoading = true
      this.errorMessage = ''
      try {
        this.turnos = await horarioService.listarTurnos()

        if (soloPropio && idPersonalForzado) {
          const { ficha, dias } = await horarioService.obtenerFuncionarioPresentacion(
            idPersonalForzado,
            this.gestionActual,
          )
          this.personalList = ficha ? [ficha] : []
          this.funcionarioSeleccionado = ficha
          this.programacionSemanal = dias
          this.horarioOriginal = dias.map((d) => d.clonar())
          this.sincronizarTurnoDesdeDias(dias)
          return
        }

        this.personalList = await horarioService.listarPersonalPresentacion(this.gestionActual)

        if (idPersonalForzado) {
          const encontrado = this.personalList.find(
            (p) => Number(p.id_personal) === Number(idPersonalForzado),
          )
          this.funcionarioSeleccionado = encontrado || this.personalList[0] || null
        } else if (this.funcionarioSeleccionado) {
          const reinc = this.personalList.find(
            (p) => Number(p.id_personal) === Number(this.funcionarioSeleccionado.id_personal),
          )
          this.funcionarioSeleccionado = reinc || this.personalList[0] || null
        } else {
          this.funcionarioSeleccionado = this.personalList[0] || null
        }

        if (this.funcionarioSeleccionado) {
          await this.cargarHorarioFuncionario(this.funcionarioSeleccionado.id_personal)
        } else {
          this.programacionSemanal = []
          this.horarioOriginal = []
        }
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar los datos de horarios.'
      } finally {
        this.isLoading = false
      }
    },

    async seleccionarFuncionario(idPersonal) {
      const funcionario = this.personalList.find(
        (p) => Number(p.id_personal) === Number(idPersonal),
      )
      if (!funcionario) return
      this.funcionarioSeleccionado = funcionario
      await this.cargarHorarioFuncionario(idPersonal)
    },

    async cargarHorarioFuncionario(idPersonal) {
      this.errorMessage = ''
      try {
        const dias = await horarioService.obtenerProgramacionSemanal(idPersonal, this.gestionActual)
        this.programacionSemanal = dias
        this.horarioOriginal = dias.map((d) => d.clonar())
        this.sincronizarTurnoDesdeDias(dias)
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar el horario semanal del funcionario.'
      }
    },

    cambiarTurnoGlobal(idTurno) {
      const turno = this.turnos.find((t) => Number(t.id_turno) === Number(idTurno))
      if (!turno) return
      this.turnoSeleccionadoId = turno.id_turno
      for (const dia of this.programacionSemanal) {
        dia.idTurno = turno.id_turno
        dia.nombreTurno = turno.nombre_turno
        dia.toleranciaMinutos = turno.tolerancia_minutos
        if (dia.esLaboral) {
          dia.horaEntrada = turno.hora_inicio_defecto
          dia.horaSalida = turno.hora_fin_defecto
        }
      }
    },

    aplicarJornadaCompletaSemanal() {
      const turno = this.turnoActual
      const entrada = turno?.hora_inicio_defecto || '08:00'
      const salida = turno?.hora_fin_defecto || '12:30'

      for (const dia of this.programacionSemanal) {
        dia.esLaboral = true
        dia.horaEntrada = entrada
        dia.horaSalida = salida
        if (turno) {
          dia.idTurno = turno.id_turno
          dia.nombreTurno = turno.nombre_turno
          dia.toleranciaMinutos = turno.tolerancia_minutos
        }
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

    async guardarHorario() {
      if (!this.funcionarioSeleccionado) {
        return { success: false, error: 'No hay funcionario seleccionado.' }
      }
      if (this.hayIncongruencias) {
        return { success: false, error: 'Existen incongruencias horarias en la matriz.' }
      }

      this.isSaving = true
      this.errorMessage = ''
      try {
        const idActual = this.funcionarioSeleccionado.id_personal
        const res = await horarioService.guardarProgramacionSemanal(
          idActual,
          this.programacionSemanal,
          this.gestionActual,
        )

        if (Array.isArray(res.dias) && res.dias.length > 0) {
          this.programacionSemanal = res.dias
        }
        this.personalList = await horarioService.listarPersonalPresentacion(this.gestionActual)
        const actualizado = this.personalList.find((p) => Number(p.id_personal) === Number(idActual))
        if (actualizado) {
          this.funcionarioSeleccionado = actualizado
        }
        this.horarioOriginal = this.programacionSemanal.map((d) => d.clonar())
        this.sincronizarTurnoDesdeDias(this.programacionSemanal)
        return res
      } catch (err) {
        return { success: false, error: err.message || 'Error al guardar el horario.' }
      } finally {
        this.isSaving = false
      }
    },

    async asignarMasivo() {
      if (this.hayIncongruencias) {
        return { success: false, error: 'Existen incongruencias horarias en la matriz.' }
      }

      this.isSaving = true
      this.errorMessage = ''
      try {
        const idActual = this.funcionarioSeleccionado?.id_personal
        const res = await horarioService.asignarHorarioMasivo(
          this.programacionSemanal,
          this.gestionActual,
        )

        this.personalList = await horarioService.listarPersonalPresentacion(this.gestionActual)
        if (idActual) {
          const reinc = this.personalList.find((p) => Number(p.id_personal) === Number(idActual))
          if (reinc) {
            this.funcionarioSeleccionado = reinc
          }
          await this.cargarHorarioFuncionario(idActual)
        } else {
          this.horarioOriginal = this.programacionSemanal.map((d) => d.clonar())
        }
        return res
      } catch (err) {
        return { success: false, error: err.message || 'Error al ejecutar la asignación masiva.' }
      } finally {
        this.isSaving = false
      }
    },

    async actualizarTurno(idTurno, payload) {
      this.isSaving = true
      try {
        const actualizado = await horarioService.actualizarTurno(idTurno, payload)
        const idx = this.turnos.findIndex((t) => Number(t.id_turno) === Number(idTurno))
        if (idx !== -1) {
          this.turnos[idx] = actualizado
        }
        for (const dia of [...this.programacionSemanal, ...this.horarioOriginal]) {
          if (Number(dia.idTurno) === Number(idTurno)) {
            dia.nombreTurno = actualizado.nombre_turno
            dia.toleranciaMinutos = actualizado.tolerancia_minutos
          }
        }
        return { success: true, turno: actualizado }
      } catch (err) {
        return { success: false, error: err.message || 'Error al actualizar el turno.' }
      } finally {
        this.isSaving = false
      }
    },
  },
})
