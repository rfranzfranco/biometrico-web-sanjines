import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { reporteService } from '../services/reporteService.js'
import { personalService } from '../services/personalService.js'
import { useAuthStore } from './authStore.js'

export const useReporteStore = defineStore('reportes', () => {
  const authStore = useAuthStore()

  const mesSeleccionado = ref(11) // Noviembre por defecto
  const gestionSeleccionada = ref(2026)
  const cargando = ref(false)

  // Filtros
  const filtroTexto = ref('')
  const filtroTipoPersonal = ref('Todos') // 'Todos', 'Docente', 'Administrativo'
  const filtroEstadoCierre = ref('Todos') // 'Todos', 'Conforme', 'Observado'

  const planillaCompleta = ref([])
  const personalNomina = ref([])
  const extractoSeleccionado = ref(null)
  const cargandoExtracto = ref(false)

  const meses = computed(() => reporteService.getMeses())
  const mesActualInfo = computed(() => reporteService.getMesInfo(mesSeleccionado.value))

  // Conjunto base condicionado por rol
  const planillaBase = computed(() => {
    if (authStore.isDocente) {
      const idPersonal = Number(authStore.user?.id_personal)
      return planillaCompleta.value.filter((p) => Number(p.id_personal) === idPersonal)
    }
    return planillaCompleta.value
  })

  // Planilla filtrada reactiva
  const planillaFiltrada = computed(() => {
    let res = [...planillaBase.value]

    // Filtro por Estado de Cierre
    if (filtroEstadoCierre.value !== 'Todos') {
      res = res.filter((p) => p.estado_cierre === filtroEstadoCierre.value)
    }

    // Filtro por Tipo de Personal
    if (filtroTipoPersonal.value === 'Docente') {
      res = res.filter(
        (p) => p.funcionario?.esDocente?.() || p.funcionario?.cargo?.tipo_personal === 'Docente',
      )
    } else if (filtroTipoPersonal.value === 'Administrativo') {
      res = res.filter(
        (p) =>
          p.funcionario?.esAdministrativo?.() ||
          p.funcionario?.cargo?.tipo_personal === 'Administrativo',
      )
    }

    // Filtro por Texto
    const txt = filtroTexto.value.trim().toLowerCase()
    if (txt) {
      res = res.filter((p) => {
        const nombre = (p.funcionario?.nombreCompleto || '').toLowerCase()
        const ci = String(p.funcionario?.ci || '').toLowerCase()
        const rda = String(p.funcionario?.rda || '').toLowerCase()
        const cargo = (p.funcionario?.cargo?.nombre_cargo || '').toLowerCase()
        return (
          nombre.includes(txt) ||
          ci.includes(txt) ||
          rda.includes(txt) ||
          cargo.includes(txt)
        )
      })
    }

    return res
  })

  // Métricas consolidadas
  const metricas = computed(() => {
    const list = planillaBase.value
    if (list.length === 0) {
      return {
        diasHabiles: mesActualInfo.value.diasHabiles,
        puntualidadPromedio: 100,
        totalMinutosAtraso: 0,
        totalLicencias: 0,
        totalObservados: 0,
      }
    }

    const sumaPorcentajes = list.reduce((acc, p) => acc + p.porcentaje_asistencia, 0)
    const puntualidadPromedio = Math.round(sumaPorcentajes / list.length)
    const totalMinutosAtraso = list.reduce((acc, p) => acc + p.minutos_atraso_total, 0)
    const totalLicencias = list.reduce((acc, p) => acc + p.licencias_autorizadas, 0)
    const totalObservados = list.filter((p) => p.esObservado).length

    return {
      diasHabiles: mesActualInfo.value.diasHabiles,
      puntualidadPromedio,
      totalMinutosAtraso,
      totalLicencias,
      totalObservados,
    }
  })

  function nombreFirmaPorCargo(idCargo, respaldo) {
    const listaPlanilla = Array.isArray(planillaCompleta.value) ? planillaCompleta.value : []
    const dePlanilla = listaPlanilla.find(
      (item) => Number(item.funcionario?.id_cargo) === idCargo,
    )?.funcionario?.nombreCompleto
    if (dePlanilla) return `Lic. ${dePlanilla}`

    const dePersonal = personalNomina.value.find(
      (p) => Number(p.id_cargo) === idCargo,
    )?.nombreCompleto
    if (dePersonal) return `Lic. ${dePersonal}`

    return respaldo
  }

  const firmaSecretaria = computed(() => nombreFirmaPorCargo(7, 'Lic. Florentino Marza Martinez'))
  const firmaDirectora = computed(() => nombreFirmaPorCargo(1, 'Lic. Betty Cortez Choque'))

  async function cargarPlanilla() {
    cargando.value = true
    try {
      const [planilla, personal] = await Promise.all([
        reporteService.generarPlanillaMes(
          mesSeleccionado.value,
          gestionSeleccionada.value,
        ),
        personalService.listar(),
      ])
      planillaCompleta.value = planilla
      personalNomina.value = personal
    } catch (err) {
      console.error('Error al generar planilla:', err)
    } finally {
      cargando.value = false
    }
  }

  async function cargarExtracto(idPersonal) {
    cargandoExtracto.value = true
    try {
      extractoSeleccionado.value = await reporteService.obtenerExtractoDetallado(
        idPersonal,
        mesSeleccionado.value,
        gestionSeleccionada.value,
      )
      return extractoSeleccionado.value
    } finally {
      cargandoExtracto.value = false
    }
  }

  function limpiarExtracto() {
    extractoSeleccionado.value = null
  }

  async function cambiarMes(idMes) {
    mesSeleccionado.value = Number(idMes)
    await cargarPlanilla()
  }

  function exportarCSV() {
    reporteService.exportarPlanillaCSV(
      planillaFiltrada.value,
      mesActualInfo.value.nombre,
      gestionSeleccionada.value,
    )
  }

  function limpiarFiltros() {
    filtroTexto.value = ''
    filtroTipoPersonal.value = 'Todos'
    filtroEstadoCierre.value = 'Todos'
  }

  return {
    mesSeleccionado,
    gestionSeleccionada,
    cargando,
    filtroTexto,
    filtroTipoPersonal,
    filtroEstadoCierre,
    meses,
    mesActualInfo,
    planillaCompleta,
    personalNomina,
    planillaBase,
    planillaFiltrada,
    metricas,
    firmaSecretaria,
    firmaDirectora,
    extractoSeleccionado,
    cargandoExtracto,
    cargarPlanilla,
    cargarExtracto,
    limpiarExtracto,
    cambiarMes,
    exportarCSV,
    limpiarFiltros,
  }
})
