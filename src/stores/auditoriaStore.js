// ViewModel de bitácora de auditoría: filtros combinados, KPIs y exportación CSV del conjunto filtrado.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { auditoriaService } from '../services/auditoriaService.js'

export const useAuditoriaStore = defineStore('auditoria', () => {
  const eventos = ref([])
  const resumen = ref(null)
  const cargando = ref(false)
  const errorMessage = ref('')

  // Filtros
  const filtroModulo = ref('Todos')
  const filtroSeveridad = ref('Todos')
  const filtroTexto = ref('')
  const filtroDesde = ref('')
  const filtroHasta = ref('')

  const modulosDisponibles = computed(() => {
    const conjunto = new Set()
    if (Array.isArray(resumen.value?.modulos)) {
      for (const m of resumen.value.modulos) {
        if (m) conjunto.add(m)
      }
    }
    for (const e of eventos.value) {
      if (e.modulo) conjunto.add(e.modulo)
    }
    return [...conjunto].sort((a, b) => a.localeCompare(b, 'es'))
  })

  const eventosFiltrados = computed(() => {
    let res = [...eventos.value]

    // Filtro por Módulo
    if (filtroModulo.value !== 'Todos') {
      res = res.filter((e) => e.modulo === filtroModulo.value)
    }

    // Filtro por Severidad
    if (filtroSeveridad.value !== 'Todos') {
      res = res.filter((e) => e.nivel_severidad === filtroSeveridad.value)
    }

    // Filtro por rango de fechas (YYYY-MM-DD)
    if (filtroDesde.value) {
      res = res.filter((e) => e.fecha_hora.slice(0, 10) >= filtroDesde.value)
    }
    if (filtroHasta.value) {
      res = res.filter((e) => e.fecha_hora.slice(0, 10) <= filtroHasta.value)
    }

    // Filtro por Texto libre
    const txt = filtroTexto.value.trim().toLowerCase()
    if (txt) {
      res = res.filter((e) => {
        const u = e.usuario.toLowerCase()
        const r = e.nombre_responsable.toLowerCase()
        const rol = e.rol.toLowerCase()
        const d = e.descripcion.toLowerCase()
        const ip = e.ip_origen.toLowerCase()
        const a = e.accion.toLowerCase()
        const m = e.modulo.toLowerCase()

        return (
          u.includes(txt) ||
          r.includes(txt) ||
          rol.includes(txt) ||
          d.includes(txt) ||
          ip.includes(txt) ||
          a.includes(txt) ||
          m.includes(txt)
        )
      })
    }

    return res
  })

  const metricas = computed(() => {
    const list = eventos.value
    const d = new Date()
    const hoyStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const hoy = list.filter((e) => e.fecha_hora.startsWith(hoyStr)).length

    if (resumen.value) {
      return {
        total: resumen.value.total,
        accesos: resumen.value.accesos,
        criticos: resumen.value.critico,
        advertencias: resumen.value.advertencia,
        hoy,
      }
    }

    return {
      total: list.length,
      accesos: list.filter((e) => e.modulo === 'Autenticación').length,
      criticos: list.filter((e) => e.esCritico).length,
      advertencias: list.filter((e) => e.esAdvertencia).length,
      hoy,
    }
  })

  async function cargarEventos(opciones = {}) {
    cargando.value = true
    errorMessage.value = ''
    try {
      const [lista, resumenApi] = await Promise.all([
        auditoriaService.listarEventos({
          desde: filtroDesde.value || undefined,
          hasta: filtroHasta.value || undefined,
          limit: opciones.limit || 500,
        }),
        auditoriaService.obtenerResumen(),
      ])
      eventos.value = lista
      resumen.value = resumenApi
    } catch (err) {
      errorMessage.value =
        err?.message || 'No se pudo cargar la bitácora de auditoría desde el servidor.'
      console.error('Error al cargar bitácora de auditoría:', err)
    } finally {
      cargando.value = false
    }
  }

  async function registrarEvento(datos) {
    const nuevo = await auditoriaService.registrarEvento(datos)
    await cargarEventos()
    return nuevo
  }

  function exportarCSV() {
    if (eventosFiltrados.value.length === 0) return false
    auditoriaService.exportarBitacoraCSV(eventosFiltrados.value)
    return true
  }

  async function limpiarFiltros() {
    const teniaFechas = Boolean(filtroDesde.value || filtroHasta.value)
    filtroModulo.value = 'Todos'
    filtroSeveridad.value = 'Todos'
    filtroTexto.value = ''
    filtroDesde.value = ''
    filtroHasta.value = ''
    if (teniaFechas) {
      await cargarEventos()
    }
  }

  return {
    eventos,
    resumen,
    cargando,
    errorMessage,
    filtroModulo,
    filtroSeveridad,
    filtroTexto,
    filtroDesde,
    filtroHasta,
    modulosDisponibles,
    eventosFiltrados,
    metricas,
    cargarEventos,
    registrarEvento,
    exportarCSV,
    limpiarFiltros,
  }
})
