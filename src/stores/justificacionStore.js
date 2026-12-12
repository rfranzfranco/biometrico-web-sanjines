// ViewModel de solicitudes de licencia/justificación, adjuntos y dictamen exclusivo de Directora.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { justificacionService } from '../services/justificacionService.js'
import { TipoLicencia } from '../models/TipoLicencia.js'
import { useAuthStore } from './authStore.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

export const useJustificacionStore = defineStore('justificaciones', () => {
  const authStore = useAuthStore()

  const justificaciones = ref([])
  const tiposLicencia = ref(TipoLicencia.getLista())
  const cargando = ref(false)
  const sincronizando = ref(false)
  const errorMessage = ref('')

  // Filtros
  const filtroTexto = ref('')
  const filtroEstado = ref('Todos')
  const filtroTipo = ref('Todos')

  const misJustificaciones = computed(() => {
    const idPersonal = Number(authStore.user?.id_personal)
    if (!idPersonal) return []
    return justificaciones.value.filter((j) => Number(j.id_personal) === idPersonal)
  })

  // Conjunto base según el rol del usuario autenticado
  const justificacionesBase = computed(() => {
    if (authStore.isDocente) {
      return misJustificaciones.value
    }
    return justificaciones.value
  })

  // Lista filtrada reactiva
  const justificacionesFiltradas = computed(() => {
    let res = [...justificacionesBase.value]

    if (filtroEstado.value !== 'Todos') {
      res = res.filter((j) => j.estado === filtroEstado.value)
    }

    if (filtroTipo.value !== 'Todos') {
      const idTipo = Number(filtroTipo.value)
      res = res.filter((j) => Number(j.id_tipo_licencia) === idTipo)
    }

    const txt = filtroTexto.value.trim().toLowerCase()
    if (txt) {
      res = res.filter((j) => {
        const nombreFuncionario = (j.funcionario?.nombreCompleto || '').toLowerCase()
        const ci = String(j.funcionario?.ci || '').toLowerCase()
        const cargo = (j.funcionario?.nombreCargo || j.funcionario?.cargo?.nombre_cargo || '').toLowerCase()
        const tipoNombre = (j.tipo_licencia?.nombre || j.tipo_licencia?.nombre_tipo || '').toLowerCase()
        const motivo = (j.motivo || '').toLowerCase()

        return (
          nombreFuncionario.includes(txt) ||
          ci.includes(txt) ||
          cargo.includes(txt) ||
          tipoNombre.includes(txt) ||
          motivo.includes(txt)
        )
      })
    }

    return res
  })

  // Métricas institucionales / personales
  const metricas = computed(() => {
    const universo = justificacionesBase.value
    const pendientes = universo.filter((j) => j.esPendiente).length
    const activasHoy = universo.filter((j) => j.estaVigenteHoy).length
    const aprobadas = universo.filter((j) => j.esAprobada).length
    const rechazadas = universo.filter((j) => j.esRechazada).length

    return {
      total: universo.length,
      pendientes,
      activasHoy,
      aprobadas,
      rechazadas,
    }
  })

  async function cargarTipos() {
    try {
      const lista = await justificacionService.listarTipos()
      if (Array.isArray(lista) && lista.length > 0) {
        tiposLicencia.value = lista
      }
    } catch {
      // Conservar catálogo base local si falla la consulta
    }
  }

  async function cargarJustificaciones() {
    cargando.value = true
    errorMessage.value = ''
    try {
      if (ES_ENTORNO_TEST) {
        await justificacionService.sincronizarEstadosLaborales()
        justificaciones.value = await justificacionService.listarTodas()
        return
      }

      const [tipos, lista] = await Promise.all([
        justificacionService.listarTipos(),
        justificacionService.listarTodas(),
      ])
      if (Array.isArray(tipos) && tipos.length > 0) {
        tiposLicencia.value = tipos
      }
      justificaciones.value = lista
    } catch (err) {
      errorMessage.value =
        err?.message || 'No se pudieron cargar las solicitudes de justificación desde el servidor.'
      console.error('Error al cargar justificaciones:', err)
    } finally {
      cargando.value = false
    }
  }

  async function solicitarLicencia(datos) {
    cargando.value = true
    try {
      const nueva = await justificacionService.crear(datos)
      await cargarJustificaciones()
      return { success: true, item: nueva }
    } catch (err) {
      return { success: false, error: err.message || 'Error al registrar la solicitud' }
    } finally {
      cargando.value = false
    }
  }

  async function dictaminarLicencia(id, { decision, observacion, dictaminadoPor }) {
    cargando.value = true
    try {
      const res = await justificacionService.dictaminar(id, {
        decision,
        observacion,
        dictaminadoPor,
      })
      await cargarJustificaciones()
      return {
        success: true,
        item: res.justificacion || res,
        diasJustificadosEnAsistencia: res.diasJustificadosEnAsistencia || 0,
      }
    } catch (err) {
      return { success: false, error: err.message || 'Error al dictaminar la solicitud' }
    } finally {
      cargando.value = false
    }
  }

  async function cancelarLicencia(id) {
    cargando.value = true
    try {
      await justificacionService.cancelar(id)
      await cargarJustificaciones()
      return { success: true }
    } catch (err) {
      return { success: false, error: err.message || 'Error al cancelar la solicitud' }
    } finally {
      cargando.value = false
    }
  }

  async function sincronizar() {
    sincronizando.value = true
    try {
      const cant = await justificacionService.sincronizarEstadosLaborales()
      await cargarJustificaciones()
      return { success: true, modificados: cant }
    } catch (err) {
      return { success: false, error: err.message || 'Error al sincronizar estados.' }
    } finally {
      sincronizando.value = false
    }
  }

  async function obtenerAdjunto(idJustificacion, opciones = {}) {
    return justificacionService.descargarAdjunto(idJustificacion, opciones)
  }

  function fechaHoyISO() {
    return justificacionService.getFechaHoyISO()
  }

  function limpiarFiltros() {
    filtroTexto.value = ''
    filtroEstado.value = 'Todos'
    filtroTipo.value = 'Todos'
  }

  return {
    justificaciones,
    tiposLicencia,
    cargando,
    sincronizando,
    errorMessage,
    filtroTexto,
    filtroEstado,
    filtroTipo,
    justificacionesFiltradas,
    metricas,
    cargarTipos,
    cargarJustificaciones,
    solicitarLicencia,
    dictaminarLicencia,
    cancelarLicencia,
    sincronizar,
    obtenerAdjunto,
    fechaHoyISO,
    limpiarFiltros,
  }
})
