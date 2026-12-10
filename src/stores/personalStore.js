// ViewModel de nómina de personal y enrolamiento biométrico de 4 muestras vía puente DigitalPersona.
import { defineStore } from 'pinia'
import { personalService } from '../services/personalService.js'
import { cargoService } from '../services/cargoService.js'
import { servicioService } from '../services/servicioService.js'
import { huellaService } from '../services/huellaService.js'
import { biometricoBridgeService } from '../services/biometricoBridgeService.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'
const MUESTRAS_REQUERIDAS_SDK = 4

const NOMBRES_DEDO = {
  0: 'Meñique Derecho',
  1: 'Anular Derecho',
  2: 'Medio Derecho',
  3: 'Índice Derecho',
  4: 'Pulgar Derecho',
  5: 'Pulgar Izquierdo',
  6: 'Índice Izquierdo',
  7: 'Medio Izquierdo',
  8: 'Anular Izquierdo',
  9: 'Meñique Izquierdo',
}

let capturaTimer = null
let cancelarSuscripcionBridge = null

export const usePersonalStore = defineStore('personal', {
  state: () => ({
    personalList: [],
    cargos: [],
    servicios: [],
    isLoading: false,
    errorMessage: null,
    filtroTexto: '',
    filtroEstado: 'Todos',
    filtroTipo: 'Todos',

    // Estado reactivo del ViewModel para Enrolamiento Biométrico Dactilar (DigitalPersona U.are.U 4500)
    dedosRegistrados: [],
    totalHuellas: 0,
    capturando: false,
    pasoCaptura: 0,
    totalMuestrasRequeridas: MUESTRAS_REQUERIDAS_SDK,
    capturaCompleta: false,
    guardandoHuella: false,

    // Telemetría y datos reales provenientes del Agente Puente DigitalPersona (puerto 4150)
    bridgeConectado: false,
    lectorConectado: false,
    lectorInfo: null,
    estadoTactil: 'espera', // espera | contacto | capturado | error | completo
    mensajeSensor: 'Verificando conexión con el lector DigitalPersona U.are.U 4500...',
    errorSensor: '',
    calidadCaptura: 0,
    previewHuellaBase64: null,
    plantillaFmdBase64: null,
    featureSetVerificacionBase64: null,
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
          const matchAsignatura = (p.asignatura_grado || '').toLowerCase().includes(query)
          const matchItem = p.item !== null && p.item !== undefined ? String(p.item).includes(query) : false
          const matchServicio = (p.servicio || '').toLowerCase().includes(query)
          return (
            matchNombre ||
            matchCi ||
            matchRda ||
            matchEspecialidad ||
            matchCargo ||
            matchAsignatura ||
            matchItem ||
            matchServicio
          )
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

    async cargarServicios() {
      try {
        this.servicios = await servicioService.listar()
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar el catálogo de servicios educativos.'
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
        return { success: true, personal: actualizado }
      } catch (err) {
        this.errorMessage = err.message || 'Error al cambiar estado del funcionario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    async reactivarPersonal(id) {
      return this.cambiarEstado(id, 'Activo')
    },

    async eliminarPersonal(id) {
      this.isLoading = true
      this.errorMessage = null
      try {
        const res = await personalService.eliminar(id)
        const index = this.personalList.findIndex((p) => p.id_personal === Number(id))
        if (index !== -1) {
          if (res?.personal) {
            this.personalList[index] = res.personal
          } else {
            this.personalList[index].estado_laboral = 'Baja Lógica'
          }
        }
        return { success: true, modo: res?.modo || 'baja_logica' }
      } catch (err) {
        this.errorMessage = err.message || 'Error al dar de baja al funcionario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    // =========================================================================
    // ENROLAMIENTO BIOMÉTRICO REAL — DIGITALPERSONA U.are.U 4500 (SDK ONE TOUCH)
    // =========================================================================
    aplicarEstadoBridge(estado) {
      this.bridgeConectado = Boolean(estado?.ok)
      this.lectorConectado = Boolean(estado?.lectorConectado)
      const lectores = Array.isArray(estado?.lectores) ? estado.lectores : []
      this.lectorInfo = lectores.length > 0 ? lectores[0] : null
      if (estado?.muestrasRequeridas) {
        this.totalMuestrasRequeridas = Number(estado.muestrasRequeridas)
      }

      if (!this.capturando && !this.capturaCompleta) {
        if (this.lectorConectado) {
          this.errorSensor = ''
          this.mensajeSensor = `Lector listo (${this.lectorInfo?.producto || 'DigitalPersona U.are.U 4500'}). Seleccione un dedo y presione Iniciar Captura.`
        } else {
          this.mensajeSensor =
            'Agente biométrico activo, pero no se detecta el lector USB DigitalPersona U.are.U 4500.'
        }
      }
    },

    manejarEventoBridge({ type, data }) {
      switch (type) {
        case 'bridge_connected':
          this.bridgeConectado = true
          this.errorSensor = ''
          break

        case 'bridge_disconnected':
          this.bridgeConectado = false
          this.lectorConectado = false
          this.lectorInfo = null
          this.capturando = false
          this.estadoTactil = 'error'
          this.errorSensor =
            'Agente biométrico local no conectado (puerto 4150). Ejecute "npm run bridge" en biometrico-api-sanjines.'
          this.mensajeSensor = 'Sin conexión con el agente del lector biométrico.'
          break

        case 'bridge_state':
          this.aplicarEstadoBridge(data)
          break

        case 'reader_status': {
          this.bridgeConectado = true
          this.lectorConectado = Boolean(data?.connected)
          const lectores = Array.isArray(data?.lectores) ? data.lectores : []
          this.lectorInfo = lectores.length > 0 ? lectores[0] : null
          if (!this.lectorConectado) {
            this.capturando = false
            this.estadoTactil = 'error'
            this.errorSensor =
              'Lector DigitalPersona U.are.U 4500 desconectado. Verifique el cable USB.'
          } else {
            this.errorSensor = ''
            if (!this.capturando && !this.capturaCompleta) {
              this.estadoTactil = 'espera'
              this.mensajeSensor = data?.message || 'Lector DigitalPersona conectado y listo.'
            }
          }
          break
        }

        case 'enroll_started':
          this.capturando = true
          this.capturaCompleta = false
          this.pasoCaptura = 0
          this.totalMuestrasRequeridas = Number(data?.requiredSamples || MUESTRAS_REQUERIDAS_SDK)
          this.estadoTactil = 'espera'
          this.errorSensor = ''
          this.mensajeSensor =
            data?.message ||
            'Lector activo. Coloque el dedo sobre el sensor óptico DigitalPersona U.are.U 4500.'
          break

        case 'finger_touch':
          if (this.capturando) {
            this.estadoTactil = 'contacto'
            this.errorSensor = ''
            this.mensajeSensor = data?.message || 'Contacto detectado. Mantenga el dedo firme...'
          }
          break

        case 'finger_gone':
          if (this.capturando) {
            this.estadoTactil = 'espera'
            this.mensajeSensor =
              data?.message || 'Dedo levantado. Vuelva a colocar el mismo dedo sobre el sensor.'
          }
          break

        case 'sample_captured':
          this.pasoCaptura = Number(data?.completed || 0)
          this.totalMuestrasRequeridas = Number(data?.total || MUESTRAS_REQUERIDAS_SDK)
          this.calidadCaptura = Number(data?.quality || 98)
          if (data?.previewBase64) {
            this.previewHuellaBase64 = data.previewBase64
          }
          this.estadoTactil = 'capturado'
          this.errorSensor = ''
          this.mensajeSensor =
            data?.message ||
            `Muestra ${this.pasoCaptura} de ${this.totalMuestrasRequeridas} capturada.`
          break

        case 'sample_quality_error':
          this.estadoTactil = 'error'
          if (data?.previewBase64) {
            this.previewHuellaBase64 = data.previewBase64
          }
          this.errorSensor =
            data?.message ||
            'Calidad insuficiente. Limpie el sensor y presione el dedo firmemente.'
          this.mensajeSensor = this.errorSensor
          break

        case 'enroll_failed':
          this.pasoCaptura = 0
          this.estadoTactil = 'error'
          this.errorSensor =
            data?.message ||
            'Las muestras no coincidieron. Use siempre el mismo dedo durante las 4 pasadas.'
          this.mensajeSensor = this.errorSensor
          break

        case 'enroll_completed':
          this.capturando = false
          this.capturaCompleta = true
          this.pasoCaptura = Number(data?.samplesCount || this.totalMuestrasRequeridas)
          this.calidadCaptura = Number(data?.quality || 98)
          this.plantillaFmdBase64 = data?.templateBase64 || null
          this.featureSetVerificacionBase64 = data?.verifyFeatureSetBase64 || null
          if (data?.previewBase64) {
            this.previewHuellaBase64 = data.previewBase64
          }
          this.estadoTactil = 'completo'
          this.errorSensor = ''
          this.mensajeSensor =
            data?.message || '¡Huella capturada correctamente! Presione Guardar Huella Dactilar.'
          break

        case 'capture_stopped':
          this.capturando = false
          if (!this.capturaCompleta) {
            this.estadoTactil = 'espera'
            this.mensajeSensor = 'Captura detenida. Puede iniciar nuevamente cuando lo desee.'
          }
          break

        case 'bridge_error':
          this.estadoTactil = 'error'
          this.errorSensor = data?.message || 'Error en el lector biométrico DigitalPersona.'
          this.mensajeSensor = this.errorSensor
          break
      }
    },

    async conectarLectorBiometrico() {
      if (!cancelarSuscripcionBridge) {
        cancelarSuscripcionBridge = biometricoBridgeService.suscribir((ev) => {
          this.manejarEventoBridge(ev)
        })
      }

      try {
        const estado = await biometricoBridgeService.consultarEstado()
        this.aplicarEstadoBridge(estado)
        return { success: true, lectorConectado: this.lectorConectado }
      } catch (err) {
        this.bridgeConectado = false
        this.lectorConectado = false
        this.lectorInfo = null
        this.errorSensor = err.message
        this.mensajeSensor = 'Agente biométrico local desconectado.'
        return { success: false, error: err.message }
      }
    },

    async desconectarLectorBiometrico() {
      if (this.capturando && !ES_ENTORNO_TEST) {
        await biometricoBridgeService.detenerEnrolamiento()
      }
      if (cancelarSuscripcionBridge) {
        cancelarSuscripcionBridge()
        cancelarSuscripcionBridge = null
      }
      this.reiniciarCaptura()
    },

    reiniciarCaptura() {
      if (capturaTimer) {
        clearInterval(capturaTimer)
        capturaTimer = null
      }
      this.capturando = false
      this.pasoCaptura = 0
      this.capturaCompleta = false
      this.guardandoHuella = false
      this.estadoTactil = 'espera'
      this.errorSensor = ''
      this.calidadCaptura = 0
      this.previewHuellaBase64 = null
      this.plantillaFmdBase64 = null
      this.featureSetVerificacionBase64 = null
      this.mensajeSensor = this.lectorConectado
        ? 'Lector listo. Presione Iniciar Captura y coloque el dedo 4 veces sobre el sensor.'
        : 'Conecte el lector DigitalPersona U.are.U 4500 y asegure que el agente local esté activo.'
    },

    async detenerCaptura() {
      if (!ES_ENTORNO_TEST) {
        await biometricoBridgeService.detenerEnrolamiento()
      }
      this.reiniciarCaptura()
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

      // En pruebas unitarias (Vitest) mantener simulación determinística de 4 muestras sin hardware USB
      if (ES_ENTORNO_TEST) {
        this.bridgeConectado = true
        this.lectorConectado = true
        this.capturando = true
        this.pasoCaptura = 1
        this.totalMuestrasRequeridas = MUESTRAS_REQUERIDAS_SDK

        return new Promise((resolve) => {
          capturaTimer = setInterval(() => {
            if (this.pasoCaptura < this.totalMuestrasRequeridas) {
              this.pasoCaptura += 1
            } else {
              clearInterval(capturaTimer)
              capturaTimer = null
              this.capturando = false
              this.capturaCompleta = true
              this.calidadCaptura = 98
              this.plantillaFmdBase64 = 'VEVTVF9GTURfRElHSVRBTFBFUlNPTkE='
              resolve({ success: true })
            }
          }, 300)
        })
      }

      // En ejecución real: exigir hardware DigitalPersona U.are.U 4500 conectado al agente local
      if (!this.bridgeConectado || !this.lectorConectado) {
        const check = await this.conectarLectorBiometrico()
        if (!check.success) {
          return { success: false, error: check.error }
        }
        if (!this.lectorConectado) {
          const msg =
            'No se detectó el lector DigitalPersona U.are.U 4500. Conecte el dispositivo USB y reintente.'
          this.errorSensor = msg
          return { success: false, error: msg }
        }
      }

      try {
        await biometricoBridgeService.iniciarEnrolamiento()
        this.capturando = true
        this.pasoCaptura = 0
        this.estadoTactil = 'espera'
        this.errorSensor = ''
        this.mensajeSensor =
          'Lector activo. Coloque el dedo sobre el sensor óptico DigitalPersona U.are.U 4500 (0 de 4).'
        return { success: true }
      } catch (err) {
        this.capturando = false
        this.estadoTactil = 'error'
        this.errorSensor = err.message
        return { success: false, error: err.message }
      }
    },

    async guardarHuella(idPersonal, numeroDedo) {
      if (!ES_ENTORNO_TEST && !this.plantillaFmdBase64) {
        return {
          success: false,
          error:
            'Debe completar las 4 capturas físicas en el lector DigitalPersona antes de guardar la huella.',
        }
      }

      this.guardandoHuella = true
      try {
        // Validación anti-duplicidad biométrica 1:N contra todas las plantillas almacenadas en MySQL
        if (!ES_ENTORNO_TEST && this.featureSetVerificacionBase64) {
          const plantillas = await huellaService.obtenerPlantillasParaCotejo()
          if (plantillas.length > 0) {
            const cotejo = await biometricoBridgeService.cotejarHuella({
              featureSetBase64: this.featureSetVerificacionBase64,
              candidatos: plantillas,
              excluirIdPersonal: idPersonal,
              excluirNumeroDedo: numeroDedo,
            })

            if (cotejo?.coincide) {
              const nombreDedoConflicto =
                NOMBRES_DEDO[cotejo.numero_dedo] || `Dedo ${cotejo.numero_dedo}`
              if (Number(cotejo.id_personal) !== Number(idPersonal)) {
                this.reiniciarCaptura()
                return {
                  success: false,
                  error: `Conflicto biométrico: esta huella ya pertenece a ${cotejo.nombre_completo} (CI: ${cotejo.ci}, ${nombreDedoConflicto}).`,
                }
              }
              this.reiniciarCaptura()
              return {
                success: false,
                error: `Dedo duplicado: esta misma huella ya está registrada en su ${nombreDedoConflicto}. Coloque un dedo diferente.`,
              }
            }
          }
        }

        const res = await huellaService.guardarHuella(idPersonal, numeroDedo, {
          calidadMuestra: this.calidadCaptura || 98,
          plantillaFmd: this.plantillaFmdBase64,
        })
        await personalService.actualizarConteoHuellas(idPersonal, res.total)
        this.actualizarHuellasPersonal(idPersonal, res.total)
        await this.cargarInfoHuellas(idPersonal)
        this.reiniciarCaptura()
        return { success: true, total: res.total, renovada: res.renovada }
      } catch (err) {
        return {
          success: false,
          error: err.message || 'No se pudo guardar la huella dactilar.',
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

    actualizarHuellasPersonal(idPersonal, totalHuellas) {
      const idx = this.personalList.findIndex((p) => p.id_personal === Number(idPersonal))
      if (idx !== -1) {
        this.personalList[idx].huellas = Number(totalHuellas)
        this.personalList[idx].tiene_huella = Number(totalHuellas) > 0
      }
    },

    clearError() {
      this.errorMessage = null
    },
  },
})
