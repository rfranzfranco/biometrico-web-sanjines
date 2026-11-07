import { defineStore } from 'pinia'
import { personalService } from '../services/personalService.js'
import { cargoService } from '../services/cargoService.js'
import { huellaService } from '../services/huellaService.js'

let capturaTimer = null

export const usePersonalStore = defineStore('personal', {
  state: () => ({
    personalList: [],
    cargos: [],
    isLoading: false,
    errorMessage: null,
    filtroTexto: '',
    filtroEstado: 'Todos',
    filtroTipo: 'Todos',
    personalSeleccionado: null,

    // Estado reactivo del ViewModel para Enrolamiento Biométrico Dactilar
    dedosRegistrados: [],
    totalHuellas: 0,
    capturando: false,
    pasoCaptura: 0,
    capturaCompleta: false,
    guardandoHuella: false,
  }),

  getters: {
    personalFiltrado: (state) => {
      let lista = [...state.personalList]

      if (state.filtroTexto.trim()) {
        const query = state.filtroTexto.toLowerCase().trim()
        lista = lista.filter((p) => {
          const matchNombre = p.nombreCompleto.toLowerCase().includes(query)
          const matchCi = p.ci.toLowerCase().includes(query)
          const matchRda = p.rda.toLowerCase().includes(query)
          const matchEspecialidad = p.especialidad.toLowerCase().includes(query)
          const matchCargo = p.nombreCargo.toLowerCase().includes(query)
          return matchNombre || matchCi || matchRda || matchEspecialidad || matchCargo
        })
      }

      if (state.filtroEstado !== 'Todos') {
        lista = lista.filter(
          (p) => p.estado_laboral.toLowerCase() === state.filtroEstado.toLowerCase(),
        )
      }

      if (state.filtroTipo !== 'Todos') {
        if (state.filtroTipo === 'Docente') {
          lista = lista.filter((p) => p.esDocente())
        } else if (state.filtroTipo === 'Administrativo') {
          lista = lista.filter((p) => p.esAdministrativo())
        }
      }

      return lista
    },

    totalPersonal: (state) => state.personalList.length,
    totalActivos: (state) => state.personalList.filter((p) => p.estaActivo()).length,
    totalDocentes: (state) => state.personalList.filter((p) => p.esDocente()).length,
    totalAdministrativos: (state) => state.personalList.filter((p) => p.esAdministrativo()).length,
    totalConHuella: (state) => state.personalList.filter((p) => p.tiene_huella).length,
  },

  actions: {
    async cargarPersonal() {
      this.isLoading = true
      this.errorMessage = null
      try {
        this.personalList = await personalService.listar()
      } catch (err) {
        this.errorMessage = err.message || 'Error al obtener la nómina de personal.'
      } finally {
        this.isLoading = false
      }
    },

    async cargarCargos() {
      try {
        this.cargos = await cargoService.listar()
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar el catálogo de cargos.'
      }
    },

    async guardarPersonal(datos) {
      this.isLoading = true
      this.errorMessage = null
      try {
        let resultado
        if (datos.id_personal) {
          resultado = await personalService.actualizar(datos.id_personal, datos)
          const index = this.personalList.findIndex((p) => p.id_personal === datos.id_personal)
          if (index !== -1) {
            this.personalList[index] = resultado
          }
        } else {
          resultado = await personalService.crear(datos)
          this.personalList.push(resultado)
        }
        return { success: true, personal: resultado }
      } catch (err) {
        this.errorMessage = err.message || 'Error al guardar los datos del funcionario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    async cambiarEstado(id, nuevoEstado) {
      this.isLoading = true
      this.errorMessage = null
      try {
        const actualizado = await personalService.cambiarEstado(id, nuevoEstado)
        const index = this.personalList.findIndex((p) => p.id_personal === Number(id))
        if (index !== -1) {
          this.personalList[index] = actualizado
        }
        return { success: true }
      } catch (err) {
        this.errorMessage = err.message || 'Error al cambiar estado del funcionario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    async eliminarPersonal(id) {
      this.isLoading = true
      this.errorMessage = null
      try {
        await personalService.eliminar(id)
        this.personalList = this.personalList.filter((p) => p.id_personal !== Number(id))
        return { success: true }
      } catch (err) {
        this.errorMessage = err.message || 'Error al dar de baja al funcionario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    // =========================================================================
    // ACCIONES VIEWMODEL DE ENROLAMIENTO BIOMÉTRICO DACTILAR (4 MUESTRAS FMD)
    // =========================================================================
    reiniciarCaptura() {
      if (capturaTimer) {
        clearInterval(capturaTimer)
        capturaTimer = null
      }
      this.capturando = false
      this.pasoCaptura = 0
      this.capturaCompleta = false
      this.guardandoHuella = false
    },

    async cargarInfoHuellas(idPersonal) {
      try {
        const dedos = await huellaService.obtenerDedosRegistrados(idPersonal)
        this.dedosRegistrados = dedos
        this.totalHuellas = dedos.length
      } catch (err) {
        this.errorMessage = err.message || 'Error al consultar huellas registradas.'
      }
    },

    async iniciarCaptura(dedoSeleccionado) {
      if (this.capturando) return { success: false }

      const yaRegistrado = this.dedosRegistrados.includes(Number(dedoSeleccionado))
      if (!yaRegistrado && this.totalHuellas >= 3) {
        return {
          success: false,
          error:
            'El funcionario ya alcanzó el máximo de 3 huellas registradas. Elimine una para enrolar otro dedo.',
        }
      }

      this.reiniciarCaptura()
      this.capturando = true
      this.pasoCaptura = 1

      return new Promise((resolve) => {
        capturaTimer = setInterval(() => {
          if (this.pasoCaptura < 4) {
            this.pasoCaptura += 1
          } else {
            clearInterval(capturaTimer)
            capturaTimer = null
            this.capturando = false
            this.capturaCompleta = true
            resolve({ success: true })
          }
        }, 420)
      })
    },

    async guardarHuella(idPersonal, numeroDedo) {
      this.guardandoHuella = true
      try {
        const res = await huellaService.guardarHuella(idPersonal, numeroDedo)
        await personalService.actualizarConteoHuellas(idPersonal, res.total)
        this.actualizarHuellasPersonal(idPersonal, res.total)
        await this.cargarInfoHuellas(idPersonal)
        this.reiniciarCaptura()
        return { success: true, total: res.total }
      } catch (err) {
        return {
          success: false,
          error: err.message || 'No se pudo almacenar la plantilla biométrica.',
        }
      } finally {
        this.guardandoHuella = false
      }
    },

    async eliminarHuella(idPersonal, numeroDedo) {
      try {
        const res = await huellaService.eliminarHuella(idPersonal, numeroDedo)
        await personalService.actualizarConteoHuellas(idPersonal, res.total)
        this.actualizarHuellasPersonal(idPersonal, res.total)
        await this.cargarInfoHuellas(idPersonal)
        return { success: true, total: res.total }
      } catch (err) {
        return {
          success: false,
          error: err.message || 'No se pudo eliminar la huella dactilar.',
        }
      }
    },

    limpiarFiltros() {
      this.filtroTexto = ''
      this.filtroEstado = 'Todos'
      this.filtroTipo = 'Todos'
    },

    seleccionarPersonal(personal) {
      this.personalSeleccionado = personal
    },

    actualizarHuellasPersonal(idPersonal, totalHuellas) {
      const idx = this.personalList.findIndex((p) => p.id_personal === Number(idPersonal))
      if (idx !== -1) {
        this.personalList[idx].huellas = Number(totalHuellas)
        this.personalList[idx].tiene_huella = Number(totalHuellas) > 0
      }
      if (
        this.personalSeleccionado &&
        this.personalSeleccionado.id_personal === Number(idPersonal)
      ) {
        this.personalSeleccionado.huellas = Number(totalHuellas)
        this.personalSeleccionado.tiene_huella = Number(totalHuellas) > 0
      }
    },

    clearError() {
      this.errorMessage = null
    },
  },
})
