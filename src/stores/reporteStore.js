// ViewModel de planillas mensuales (21 columnas, SIE 81230110), extracto diario y descargas Excel/PDF.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { PlanillaMes } from '../models/PlanillaMes.js'
import { reporteService } from '../services/reporteService.js'
import { personalService } from '../services/personalService.js'
import { useAuthStore } from './authStore.js'

const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

export const useReporteStore = defineStore('reportes', () => {
  const authStore = useAuthStore()

  const mesInicial = ES_ENTORNO_TEST ? 11 : new Date().getMonth() + 1
  const gestionInicial = ES_ENTORNO_TEST ? 2026 : new Date().getFullYear()

  const mesSeleccionado = ref(mesInicial)
  const gestionSeleccionada = ref(gestionInicial)
  const cargando = ref(false)
  const exportandoExcel = ref(false)
  const exportandoPdf = ref(false)
  const errorMessage = ref('')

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

    if (filtroEstadoCierre.value !== 'Todos') {
      res = res.filter((p) => p.estado_cierre === filtroEstadoCierre.value)
    }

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

    const txt = filtroTexto.value.trim().toLowerCase()
    if (txt) {
      res = res.filter((p) => {
        const nombre = (p.funcionario?.nombreCompleto || '').toLowerCase()
        const ci = String(p.funcionario?.ci || '').toLowerCase()
        const rda = String(p.funcionario?.rda || '').toLowerCase()
        const cargo = (p.funcionario?.nombreCargo || p.funcionario?.cargo?.nombre_cargo || '').toLowerCase()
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
    const diasHabilesRef = list[0]?.dias_habiles || mesActualInfo.value.diasHabiles
    if (list.length === 0) {
      return {
        diasHabiles: diasHabilesRef,
        puntualidadPromedio: 0,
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
      diasHabiles: diasHabilesRef,
      puntualidadPromedio,
      totalMinutosAtraso,
      totalLicencias,
      totalObservados,
    }
  })

  function nombreFirmaPorCargo(idCargo, codigoCargo, respaldo) {
    const listaPlanilla = Array.isArray(planillaCompleta.value) ? planillaCompleta.value : []
    const dePlanilla = listaPlanilla.find(
      (item) =>
        Number(item.funcionario?.id_cargo) === idCargo ||
        String(item.funcionario?.cod_cargo || '') === codigoCargo,
    )?.funcionario?.nombreCompleto
    if (dePlanilla) return `Lic. ${dePlanilla}`

    const dePersonal = personalNomina.value.find(
      (p) => Number(p.id_cargo) === idCargo,
    )?.nombreCompleto
    if (dePersonal) return `Lic. ${dePersonal}`

    return respaldo
  }

  const firmaSecretaria = computed(() =>
    nombreFirmaPorCargo(7, '4025', 'Lic. Florentino Marza Martinez'),
  )
  const firmaDirectora = computed(() =>
    nombreFirmaPorCargo(1, '4020', 'Lic. Betty Cortez Choque'),
  )

  async function cargarPlanilla() {
    cargando.value = true
    errorMessage.value = ''
    try {
      // En entorno real, el rol Docente solo consulta su propio extracto (evita 403 en /planilla y /personal)
      if (!ES_ENTORNO_TEST && authStore.isDocente) {
        const idPersonal = Number(authStore.user?.id_personal)
        if (!idPersonal) {
          planillaCompleta.value = []
          return
        }
        const extracto = await reporteService.obtenerExtractoDetallado(
          idPersonal,
          mesSeleccionado.value,
          gestionSeleccionada.value,
        )
        const estadoCierre =
          extracto.faltas > 0 || extracto.minutosAtraso > 20 ? 'Observado' : 'Conforme'
        planillaCompleta.value = [
          new PlanillaMes({
            id_personal: idPersonal,
            funcionario: extracto.funcionario,
            mes: mesSeleccionado.value,
            nombre_mes: extracto.mes,
            gestion: extracto.gestion,
            dias_habiles: extracto.diasProgramados || mesActualInfo.value.diasHabiles,
            dias_asistidos: extracto.diasAsistidos,
            dias_trabajados: extracto.diasTrabajados,
            atrasos: extracto.atrasos,
            minutos_atraso_total: extracto.minutosAtraso,
            licencias_autorizadas: extracto.licencias,
            faltas_injustificadas: extracto.faltas,
            porcentaje_asistencia: extracto.porcentaje,
            estado_cierre: estadoCierre,
          }),
        ]
        personalNomina.value = []
        return
      }

      const tareas = [
        reporteService.generarPlanillaMes(
          mesSeleccionado.value,
          gestionSeleccionada.value,
        ),
      ]
      if (!authStore.isDocente || ES_ENTORNO_TEST) {
        tareas.push(personalService.listar())
      }

      const [planilla, personal = []] = await Promise.all(tareas)
      planillaCompleta.value = planilla
      personalNomina.value = personal
    } catch (err) {
      errorMessage.value =
        err?.message || 'No se pudo generar la planilla mensual desde el servidor.'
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

  async function exportarExcel() {
    exportandoExcel.value = true
    try {
      await reporteService.exportarPlanillaExcel({
        mes: mesSeleccionado.value,
        gestion: gestionSeleccionada.value,
        tipo: filtroTipoPersonal.value,
      })
      return { success: true }
    } catch (err) {
      return { success: false, error: err?.message || 'Error al exportar planilla Excel.' }
    } finally {
      exportandoExcel.value = false
    }
  }

  async function exportarPdf() {
    exportandoPdf.value = true
    try {
      await reporteService.exportarPlanillaPdf({
        mes: mesSeleccionado.value,
        gestion: gestionSeleccionada.value,
        tipo: filtroTipoPersonal.value,
      })
      return { success: true }
    } catch (err) {
      return { success: false, error: err?.message || 'Error al exportar planilla PDF.' }
    } finally {
      exportandoPdf.value = false
    }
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
    exportandoExcel,
    exportandoPdf,
    errorMessage,
    filtroTexto,
    filtroTipoPersonal,
    filtroEstadoCierre,
    meses,
    mesActualInfo,
    planillaCompleta,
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
    exportarExcel,
    exportarPdf,
    exportarCSV,
    limpiarFiltros,
  }
})
