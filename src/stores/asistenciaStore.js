import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { asistenciaService } from '../services/asistenciaService.js'
import { horarioService } from '../services/horarioService.js'
import { useBiometricAudio } from '../composables/useBiometricAudio.js'

export const useAsistenciaStore = defineStore('asistencia', () => {
  const { playSuccess, playWarning, playError } = useBiometricAudio()
  const marcaciones = ref([])
  const fechaFiltro = ref(asistenciaService.getFechaHoyISO())
  const filtroTexto = ref('')
  const filtroEstado = ref('Todos')
  const isLoading = ref(false)
  const personalSimulacion = ref([])

  // Estados de la Terminal Biométrica
  const audioHabilitado = ref(true)
  const panelSimulacionVisible = ref(false)
  const sensorConectado = ref(true)
  const estadoEscaner = ref('espera') // 'espera' | 'leyendo' | 'exito' | 'rechazo'
  const mensajeEscaner = ref('Coloque su huella dactilar sobre el sensor')

  // Toast flotante interactivo de marcación
  const toastVisible = ref(false)
  const toastDatos = ref(null)
  let toastTimeout = null

  /**
   * Carga la nómina de marcaciones desde el servicio con persistencia.
   */
  async function cargarMarcaciones(fechaOpcional = null) {
    isLoading.value = true
    try {
      marcaciones.value = await asistenciaService.listarMarcaciones(fechaOpcional)
    } finally {
      isLoading.value = false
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
   * Procesa una marcación biométrica (real o simulada).
   */
  async function procesarMarcacion({ idPersonal, fechaISO = null, horaStr = null }) {
    estadoEscaner.value = 'leyendo'
    mensajeEscaner.value = 'Procesando lectura dactilar...'

    await new Promise((resolve) => setTimeout(resolve, 380))

    try {
      const res = await asistenciaService.registrarAsistencia({
        idPersonal,
        fechaISO: fechaISO || asistenciaService.getFechaHoyISO(),
        horaStr,
      })

      if (res.success && !res.esRechazado) {
        // Marcación aceptada
        estadoEscaner.value = 'exito'
        mensajeEscaner.value = `¡Marcación Exitosa! ${res.asistencia.tipo_marca} registrada`

        if (audioHabilitado.value) {
          if (res.asistencia.esTolerancia) {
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
        // Marcación rechazada o duplicada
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

      await cargarMarcaciones()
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
      // Regresar al estado de reposo tras 3 segundos
      setTimeout(() => {
        if (estadoEscaner.value !== 'leyendo') {
          estadoEscaner.value = 'espera'
          mensajeEscaner.value = 'Coloque su huella dactilar sobre el sensor'
        }
      }, 3000)
    }
  }

  function fechaHoyISO() {
    return asistenciaService.getFechaHoyISO()
  }

  /**
   * Carga los funcionarios con horario asignado para el simulador de la terminal.
   */
  async function cargarPersonalSimulacion() {
    const lista = await horarioService.listarPersonalPresentacion()
    personalSimulacion.value = lista.filter((p) => p.tieneHorario)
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
    return marcacionesHoy.value.slice(0, 6)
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
      if (!mapa.has(m.id_personal)) {
        mapa.set(m.id_personal, {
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
      const j = mapa.get(m.id_personal)
      if (m.esEntrada && !j.entrada) {
        j.entrada = m
      } else if (m.esSalida && !j.salida) {
        j.salida = m
      }
    }
    return Array.from(mapa.values())
  })

  const jornadasFiltradas = computed(() => {
    let lista = jornadasConsolidadas.value

    // Filtro por texto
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

    // Filtro por estado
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
    audioHabilitado,
    panelSimulacionVisible,
    sensorConectado,
    estadoEscaner,
    mensajeEscaner,
    toastVisible,
    toastDatos,
    cargarMarcaciones,
    mostrarToast,
    cerrarToast,
    procesarMarcacion,
    toggleAudio,
    togglePanelSimulacion,
    limpiarFiltros,
    fechaHoyISO,
    personalSimulacion,
    cargarPersonalSimulacion,
    marcacionesHoy,
    ultimasMarcaciones,
    metricasHoy,
    jornadasConsolidadas,
    jornadasFiltradas,
  }
})
