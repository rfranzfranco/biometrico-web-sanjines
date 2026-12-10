// ViewModel del tablero operativo de Inicio: consolida KPIs diarios, serie semanal y vista propia Docente.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { asistenciaService } from '../services/asistenciaService.js'
import { useAuthStore } from './authStore.js'

export const useInicioStore = defineStore('inicio', () => {
  const authStore = useAuthStore()

  const resumen = ref(null)
  const cargando = ref(false)
  const errorMessage = ref('')
  const ultimaActualizacion = ref(null)
  const tabActiva = ref('pendientes') // 'pendientes' | 'licencias' | 'marcaciones'

  const esModoDocente = computed(() => resumen.value?.modo === 'docente' || authStore.isDocente)
  const esDiaHabil = computed(() => Boolean(resumen.value?.esDiaHabil))
  const turnoActivo = computed(
    () =>
      resumen.value?.turno || {
        nombre_turno: 'Mañana',
        hora_entrada: '08:00',
        hora_salida: '12:30',
        tolerancia_minutos: 5,
      },
  )

  const resumenHoy = computed(
    () =>
      resumen.value?.resumenHoy || {
        programadosHoy: 0,
        esperadosEfectivos: 0,
        asistieronHoy: 0,
        puntualesHoy: 0,
        atrasosHoy: 0,
        salidasHoy: 0,
        enLicenciaHoy: 0,
        faltanMarcarHoy: 0,
        porcentajeAsistencia: 0,
      },
  )

  const justificaciones = computed(
    () =>
      resumen.value?.justificaciones || {
        pendientes: 0,
        aprobadasVigentesHoy: 0,
        solicitadasMes: 0,
        rechazadasMes: 0,
        total: 0,
      },
  )

  const plantel = computed(
    () =>
      resumen.value?.plantel || {
        totalVigentes: 0,
        totalActivos: 0,
        totalEnLicencia: 0,
        conHuella: 0,
        sinHuella: 0,
        conHorario: 0,
        sinHorario: 0,
      },
  )

  const serieUltimosDias = computed(() => resumen.value?.serieUltimosDias || [])

  const listasOperativas = computed(
    () =>
      resumen.value?.listasOperativas || {
        pendientesPorMarcar: [],
        enLicenciaHoy: [],
        justificacionesPendientes: [],
        ultimasMarcacionesHoy: [],
      },
  )

  // Datos exclusivos del Portal Docente
  const miHorarioHoy = computed(() => resumen.value?.miHorarioHoy || { esLaboral: false })
  const miJornadaHoy = computed(
    () =>
      resumen.value?.miJornadaHoy || {
        estadoHoy: 'Sin programación hoy',
        entrada: null,
        salida: null,
        licenciaHoy: null,
      },
  )
  const miResumenMes = computed(
    () =>
      resumen.value?.miResumenMes || {
        nombreMes: '',
        gestion: new Date().getFullYear(),
        diasProgramados: 0,
        diasAsistidos: 0,
        puntuales: 0,
        atrasos: 0,
        minutosAtraso: 0,
        licencias: 0,
        faltas: 0,
        porcentaje: 0,
      },
  )
  const misJustificaciones = computed(
    () =>
      resumen.value?.misJustificaciones || {
        total: 0,
        pendientes: 0,
        aprobadas: 0,
        rechazadas: 0,
        recientes: [],
      },
  )
  const misUltimasMarcaciones = computed(() => resumen.value?.misUltimasMarcaciones || [])

  async function cargarResumenInicio(fechaOpcional = null) {
    cargando.value = true
    errorMessage.value = ''
    try {
      const data = await asistenciaService.obtenerResumenInicio(fechaOpcional, {
        esDocente: authStore.isDocente,
        idPersonal: authStore.user?.id_personal,
      })
      resumen.value = data
      ultimaActualizacion.value = new Date()
    } catch (err) {
      if (err?.isAuthExpired) {
        return
      }
      errorMessage.value =
        err?.message || 'No se pudo cargar el resumen operativo de asistencia.'
    } finally {
      cargando.value = false
    }
  }

  return {
    resumen,
    cargando,
    errorMessage,
    ultimaActualizacion,
    tabActiva,
    esModoDocente,
    esDiaHabil,
    turnoActivo,
    resumenHoy,
    justificaciones,
    plantel,
    serieUltimosDias,
    listasOperativas,
    miHorarioHoy,
    miJornadaHoy,
    miResumenMes,
    misJustificaciones,
    misUltimasMarcaciones,
    cargarResumenInicio,
  }
})
