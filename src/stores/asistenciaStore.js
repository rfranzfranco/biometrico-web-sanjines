// ViewModel de marcaciones biométricas 1:N en kiosco y monitoreo consolidado por fecha.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { asistenciaService } from '../services/asistenciaService.js'
import { horarioService } from '../services/horarioService.js'
import { huellaService } from '../services/huellaService.js'
import { biometricoBridgeService } from '../services/biometricoBridgeService.js'
import { useBiometricAudio } from '../composables/useBiometricAudio.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

export const useAsistenciaStore = defineStore('asistencia', () => {
  const { playSuccess, playWarning, playError } = useBiometricAudio()
  const marcaciones = ref([])
  const fechaFiltro = ref(asistenciaService.getFechaHoyISO())
  const filtroTexto = ref('')
  const filtroEstado = ref('Todos')
  const isLoading = ref(false)
  const errorMessage = ref('')
  const personalSimulacion = ref([])

  // Configuración institucional de turno Mañana (dinámica desde /api/turnos)
  const toleranciaOficial = ref(5)

  // Estados de la Terminal Biométrica (U.are.U 4500 real + pruebas)
  const audioHabilitado = ref(true)
  const panelSimulacionVisible = ref(false)
  const usarHoraPruebaEnLector = ref(false)
  const fechaPruebaLector = ref(asistenciaService.getFechaHoyISO())
  const horaPruebaLector = ref('08:04')

  const sensorConectado = ref(ES_ENTORNO_TEST)
  const puenteConectado = ref(ES_ENTORNO_TEST)
  const lectorProducto = ref(ES_ENTORNO_TEST ? 'DigitalPersona U.are.U 4500' : '')
  const lectorSerial = ref('')
  const plantillasCotejo = ref([])
  const ultimaPreviewHuella = ref(null)
  const estadoEscaner = ref('espera') // 'espera' | 'leyendo' | 'exito' | 'rechazo'
  const mensajeEscaner = ref('Coloque su huella dactilar sobre el sensor')

  // Toast flotante interactivo de marcación
  const toastVisible = ref(false)
  const toastDatos = ref(null)
  let toastTimeout = null
  let resetEscanerTimeout = null
  let cancelarSuscripcionBridge = null
  let procesandoLecturaReal = false

  function programarReinicioEscaner(ms = 3000) {
    if (resetEscanerTimeout) clearTimeout(resetEscanerTimeout)
    resetEscanerTimeout = setTimeout(() => {
      if (estadoEscaner.value !== 'leyendo') {
        estadoEscaner.value = 'espera'
        mensajeEscaner.value = 'Coloque su huella dactilar sobre el sensor'
        ultimaPreviewHuella.value = null
      }
    }, ms)
  }

  /**
   * Carga las marcaciones desde la API REST (o respaldo en modo test).
   */
  async function cargarMarcaciones(fechaOpcional = null) {
    isLoading.value = true
    errorMessage.value = ''
    try {
      marcaciones.value = await asistenciaService.listarMarcaciones(fechaOpcional || null)
    } catch (err) {
      errorMessage.value =
        err?.message || 'No se pudieron cargar los registros de asistencia desde el servidor.'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Carga la tolerancia reglamentaria vigente del Turno Mañana desde /api/turnos.
   */
  async function cargarToleranciaOficial() {
    try {
      const turnos = await horarioService.listarTurnos()
      const manana = turnos.find((t) => t.esManana()) || turnos[0]
      if (manana) {
        toleranciaOficial.value = Number(manana.tolerancia_minutos ?? 5)
      }
    } catch {
      // Conservar valor vigente si el servicio falla temporalmente
    }
  }

  function normalizarPreviewDataUri(raw) {
    if (!raw || typeof raw !== 'string') return null
    return raw.startsWith('data:image/') ? raw : `data:image/png;base64,${raw}`
  }

  /**
   * Carga las huellas activas registradas para identificación 1:N en la Terminal Kiosco.
   */
  async function cargarPlantillasKiosco() {
    if (ES_ENTORNO_TEST) return []
    try {
      const lista = await huellaService.obtenerPlantillasParaCotejo({ soloActivos: true })
      plantillasCotejo.value = Array.isArray(lista) ? lista : []
      return plantillasCotejo.value
    } catch {
      plantillasCotejo.value = []
      return []
    }
  }

  /**
   * Muestra la tarjeta emergente de marcación por 5 segundos.
   */
  function mostrarToast(datos) {
    if (toastTimeout) clearTimeout(toastTimeout)
    toastDatos.value = datos
    toastVisible.value = true
    toastTimeout = setTimeout(() => {
      toastVisible.value = false
    }, 5000)
  }

  function cerrarToast() {
    if (toastTimeout) clearTimeout(toastTimeout)
    toastVisible.value = false
    toastDatos.value = null
  }

  /**
   * Procesa una marcación biométrica (real desde lector U.are.U 4500 o simulada desde Banco de Pruebas).
   */
  async function procesarMarcacion({
    idPersonal,
    fechaISO = null,
    horaStr = null,
    observaciones = '',
  }) {
    estadoEscaner.value = 'leyendo'
    mensajeEscaner.value = 'Procesando lectura dactilar...'

    if (ES_ENTORNO_TEST) {
      await new Promise((resolve) => setTimeout(resolve, 380))
    }

    try {
      const res = await asistenciaService.registrarAsistencia({
        idPersonal,
        fechaISO: fechaISO || (ES_ENTORNO_TEST ? asistenciaService.getFechaHoyISO() : null),
        horaStr,
        observaciones,
      })

      if (res.success && !res.esRechazado) {
        estadoEscaner.value = 'exito'
        mensajeEscaner.value = `¡Marcación Exitosa! ${res.asistencia.tipo_marca} registrada`

        if (audioHabilitado.value) {
          if (res.asistencia.esAtraso || res.asistencia.esTolerancia) {
            playWarning()
          } else {
            playSuccess()
          }
        }

        mostrarToast({
          esValido: true,
          asistencia: res.asistencia,
          funcionario: res.funcionario,
        })
      } else {
        estadoEscaner.value = 'rechazo'
        mensajeEscaner.value = res.motivoRechazo || 'Marcación no admitida'

        if (audioHabilitado.value) {
          playError()
        }

        mostrarToast({
          esValido: false,
          tipoMarca: res.tipoMarca || 'Rechazado',
          motivoRechazo: res.motivoRechazo,
          funcionario: res.funcionario,
        })
      }

      await cargarMarcaciones(fechaISO || asistenciaService.getFechaHoyISO())
      return res
    } catch (err) {
      estadoEscaner.value = 'rechazo'
      mensajeEscaner.value = err.message || 'Error al procesar la marcación'

      if (audioHabilitado.value) {
        playError()
      }

      mostrarToast({
        esValido: false,
        tipoMarca: 'Error de Sistema',
        motivoRechazo: err.message,
        funcionario: null,
      })
      return { success: false, error: err.message }
    } finally {
      programarReinicioEscaner(3000)
    }
  }

  /**
   * Procesa una muestra biométrica real recibida desde el puente DigitalPersona U.are.U 4500.
   */
  async function procesarMuestraBiometricaReal(payload) {
    if (procesandoLecturaReal) return
    procesandoLecturaReal = true

    try {
      if (payload?.previewBase64) {
        ultimaPreviewHuella.value = normalizarPreviewDataUri(payload.previewBase64)
      }
      estadoEscaner.value = 'leyendo'
      mensajeEscaner.value = 'Identificando huella dactilar...'

      if (plantillasCotejo.value.length === 0) {
        await cargarPlantillasKiosco()
      }

      if (plantillasCotejo.value.length === 0) {
        estadoEscaner.value = 'rechazo'
        mensajeEscaner.value = 'No hay huellas registradas en el plantel activo.'
        if (audioHabilitado.value) playError()
        mostrarToast({
          esValido: false,
          tipoMarca: 'Sin Huellas',
          motivoRechazo:
            'Aún no existen huellas enroladas en el plantel activo. Enrole primero en Docentes y Personal.',
          funcionario: null,
        })
        programarReinicioEscaner(3000)
        return
      }

      const cotejo = await biometricoBridgeService.cotejarHuella({
        featureSetBase64: payload?.featureSetBase64,
        candidatos: plantillasCotejo.value,
      })

      const idIdentificado = Number(cotejo?.id_personal ?? cotejo?.idPersonal ?? 0)
      if (!cotejo?.coincide || !idIdentificado) {
        estadoEscaner.value = 'rechazo'
        mensajeEscaner.value = 'Huella dactilar no reconocida'
        if (audioHabilitado.value) playError()
        mostrarToast({
          esValido: false,
          tipoMarca: 'No Reconocida',
          motivoRechazo:
            'La huella no corresponde a ningún funcionario activo con registro dactilar.',
          funcionario: null,
        })
        programarReinicioEscaner(3000)
        return
      }

      const usarPrueba = panelSimulacionVisible.value && usarHoraPruebaEnLector.value
      await procesarMarcacion({
        idPersonal: idIdentificado,
        fechaISO: usarPrueba ? fechaPruebaLector.value : null,
        horaStr: usarPrueba ? horaPruebaLector.value : null,
        observaciones: usarPrueba
          ? 'Marcación verificada con lector U.are.U 4500 (horario de prueba)'
          : 'Verificación biométrica U.are.U 4500',
      })
    } catch (err) {
      estadoEscaner.value = 'rechazo'
      mensajeEscaner.value = err?.message || 'Error al verificar la huella en el lector.'
      if (audioHabilitado.value) playError()
      mostrarToast({
        esValido: false,
        tipoMarca: 'Error Biométrico',
        motivoRechazo: err?.message || 'Error al verificar la huella en el lector.',
        funcionario: null,
      })
      programarReinicioEscaner(3000)
    } finally {
      procesandoLecturaReal = false
    }
  }

  async function manejarEventoPuenteKiosco({ type, data }) {
    if (type === 'bridge_connected') {
      puenteConectado.value = true
      await consultarEIniciarVerificacionLector()
      return
    }
    if (type === 'bridge_disconnected') {
      puenteConectado.value = false
      sensorConectado.value = false
      lectorProducto.value = ''
      lectorSerial.value = ''
      return
    }
    if (type === 'reader_status') {
      const conectado = Boolean(data?.connected)
      sensorConectado.value = conectado
      const lector = data?.lectores?.[0] || null
      lectorProducto.value = lector?.producto || ''
      lectorSerial.value = lector?.serial || ''
      if (conectado) {
        await consultarEIniciarVerificacionLector()
      }
      return
    }
    if (type === 'reader_connect') {
      sensorConectado.value = true
      await consultarEIniciarVerificacionLector()
      return
    }
    if (type === 'reader_disconnect') {
      sensorConectado.value = false
      lectorProducto.value = ''
      lectorSerial.value = ''
      return
    }
    if (type === 'finger_touch') {
      if (!procesandoLecturaReal && estadoEscaner.value === 'espera') {
        estadoEscaner.value = 'leyendo'
        mensajeEscaner.value = 'Capturando huella dactilar...'
      }
      return
    }
    if (type === 'sample_quality_error') {
      if (data?.previewBase64) {
        ultimaPreviewHuella.value = normalizarPreviewDataUri(data.previewBase64)
      }
      estadoEscaner.value = 'rechazo'
      mensajeEscaner.value = data?.message || 'Coloque el dedo firmemente sobre el sensor.'
      if (audioHabilitado.value) playError()
      programarReinicioEscaner(2500)
      return
    }
    if (type === 'verify_captured') {
      await procesarMuestraBiometricaReal(data)
    }
  }

  async function consultarEIniciarVerificacionLector() {
    if (ES_ENTORNO_TEST) return
    try {
      const estado = await biometricoBridgeService.consultarEstado()
      puenteConectado.value = true
      sensorConectado.value = Boolean(estado?.lectorConectado)
      const lector = estado?.lectores?.[0] || null
      lectorProducto.value = lector?.producto || ''
      lectorSerial.value = lector?.serial || ''

      if (sensorConectado.value && estado?.modo !== 'verifying') {
        await biometricoBridgeService.iniciarVerificacion()
      }
    } catch {
      puenteConectado.value = false
      sensorConectado.value = false
      lectorProducto.value = ''
      lectorSerial.value = ''
    }
  }

  /**
   * Inicializa el modo Kiosco en tiempo real: carga huellas activas, conecta el puente y activa la escucha.
   */
  async function conectarKioscoBiometrico() {
    await cargarToleranciaOficial()
    if (ES_ENTORNO_TEST) {
      sensorConectado.value = true
      puenteConectado.value = true
      return
    }

    await cargarPlantillasKiosco()
    if (!cancelarSuscripcionBridge) {
      cancelarSuscripcionBridge = biometricoBridgeService.suscribir(manejarEventoPuenteKiosco)
    }
    await consultarEIniciarVerificacionLector()
  }

  /**
   * Detiene la escucha del lector U.are.U 4500 y libera el sensor al salir del Kiosco.
   */
  async function desconectarKioscoBiometrico() {
    if (resetEscanerTimeout) {
      clearTimeout(resetEscanerTimeout)
      resetEscanerTimeout = null
    }
    ultimaPreviewHuella.value = null
    procesandoLecturaReal = false

    if (cancelarSuscripcionBridge) {
      cancelarSuscripcionBridge()
      cancelarSuscripcionBridge = null
    }
    if (!ES_ENTORNO_TEST) {
      await biometricoBridgeService.detenerVerificacion()
    }
  }

  function fechaHoyISO() {
    return asistenciaService.getFechaHoyISO()
  }

  /**
   * Carga los funcionarios con horario asignado para el simulador de la terminal.
   */
  async function cargarPersonalSimulacion() {
    try {
      const lista = await horarioService.listarPersonalPresentacion()
      personalSimulacion.value = lista.filter((p) => p.tieneHorario)
    } catch {
      personalSimulacion.value = []
    }
    return personalSimulacion.value
  }

  function toggleAudio() {
    audioHabilitado.value = !audioHabilitado.value
  }

  function togglePanelSimulacion() {
    panelSimulacionVisible.value = !panelSimulacionVisible.value
  }

  function limpiarFiltros() {
    filtroTexto.value = ''
    filtroEstado.value = 'Todos'
    fechaFiltro.value = asistenciaService.getFechaHoyISO()
  }

  // Getters computados
  const marcacionesHoy = computed(() => {
    const hoy = asistenciaService.getFechaHoyISO()
    return marcaciones.value.filter((m) => m.fecha === hoy)
  })

  const ultimasMarcaciones = computed(() => {
    const lista = marcacionesHoy.value.length > 0 ? marcacionesHoy.value : marcaciones.value
    return lista.slice(0, 6)
  })

  const metricasHoy = computed(() => {
    const hoy = asistenciaService.getFechaHoyISO()
    const delDia = marcaciones.value.filter((m) => m.fecha === hoy)
    const entradas = delDia.filter((m) => m.esEntrada)
    const salidas = delDia.filter((m) => m.esSalida)

    const puntuales = entradas.filter((m) => m.esPuntual).length
    const atrasos = entradas.filter((m) => m.esAtraso || m.esTolerancia).length

    return {
      totalJornadas: entradas.length,
      totalPuntuales: puntuales,
      totalAtrasos: atrasos,
      totalSalidas: salidas.length,
    }
  })

  const jornadasConsolidadas = computed(() => {
    const fecha = fechaFiltro.value
    const registrosFecha = fecha
      ? marcaciones.value.filter((m) => m.fecha === fecha)
      : marcaciones.value

    const mapa = new Map()
    for (const m of registrosFecha) {
      const clave = `${m.id_personal}-${m.fecha}`
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          id_personal: m.id_personal,
          fecha: m.fecha,
          nombre_funcionario: m.nombre_funcionario,
          ci: m.ci,
          cargo: m.cargo,
          especialidad: m.especialidad,
          item: m.item,
          iniciales: m.iniciales,
          entrada: null,
          salida: null,
        })
      }
      const j = mapa.get(clave)
      if (m.esEntrada && !j.entrada) {
        j.entrada = m
      } else if (m.esSalida && !j.salida) {
        j.salida = m
      }
    }
    return Array.from(mapa.values())
  })

  const metricasVista = computed(() => {
    const jornadas = jornadasConsolidadas.value
    const entradas = jornadas.filter((j) => Boolean(j.entrada)).map((j) => j.entrada)
    const salidas = jornadas.filter((j) => Boolean(j.salida))
    const puntuales = entradas.filter((e) => e.esPuntual).length
    const atrasos = entradas.filter((e) => e.esAtraso || e.esTolerancia).length

    return {
      totalJornadas: entradas.length,
      totalPuntuales: puntuales,
      totalAtrasos: atrasos,
      totalSalidas: salidas.length,
    }
  })

  const jornadasFiltradas = computed(() => {
    let lista = jornadasConsolidadas.value

    const q = filtroTexto.value.trim().toLowerCase()
    if (q) {
      lista = lista.filter((j) => {
        const nombre = (j.nombre_funcionario || '').toLowerCase()
        const ci = (j.ci || '').toLowerCase()
        const cargo = (j.cargo || '').toLowerCase()
        const esp = (j.especialidad || '').toLowerCase()
        const obsEnt = (j.entrada?.observaciones || '').toLowerCase()
        const obsSal = (j.salida?.observaciones || '').toLowerCase()
        return (
          nombre.includes(q) ||
          ci.includes(q) ||
          cargo.includes(q) ||
          esp.includes(q) ||
          obsEnt.includes(q) ||
          obsSal.includes(q)
        )
      })
    }

    if (filtroEstado.value !== 'Todos') {
      const e = filtroEstado.value.toLowerCase()
      lista = lista.filter((j) => {
        if (e === 'puntual') return j.entrada?.esPuntual
        if (e === 'atraso') return j.entrada?.esAtraso
        if (e === 'tolerancia') return j.entrada?.esTolerancia
        if (e === 'salida') return !!j.salida
        return true
      })
    }

    return lista
  })

  return {
    marcaciones,
    fechaFiltro,
    filtroTexto,
    filtroEstado,
    isLoading,
    errorMessage,
    toleranciaOficial,
    audioHabilitado,
    panelSimulacionVisible,
    usarHoraPruebaEnLector,
    fechaPruebaLector,
    horaPruebaLector,
    sensorConectado,
    puenteConectado,
    lectorProducto,
    lectorSerial,
    plantillasCotejo,
    ultimaPreviewHuella,
    estadoEscaner,
    mensajeEscaner,
    toastVisible,
    toastDatos,
    cargarMarcaciones,
    cargarToleranciaOficial,
    cargarPlantillasKiosco,
    conectarKioscoBiometrico,
    desconectarKioscoBiometrico,
    consultarEIniciarVerificacionLector,
    mostrarToast,
    cerrarToast,
    procesarMarcacion,
    toggleAudio,
    togglePanelSimulacion,
    limpiarFiltros,
    fechaHoyISO,
    personalSimulacion,
    cargarPersonalSimulacion,
    ultimasMarcaciones,
    metricasHoy,
    metricasVista,
    jornadasFiltradas,
  }
})
