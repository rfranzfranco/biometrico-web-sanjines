import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { auditoriaService } from '../services/auditoriaService.js'

export const useAuditoriaStore = defineStore('auditoria', () => {
  const eventos = ref([])
  const cargando = ref(false)

  // Filtros
  const filtroModulo = ref('Todos')
  const filtroSeveridad = ref('Todos')
  const filtroTexto = ref('')

  const modulosDisponibles = [
    'Autenticación',
    'Biometría',
    'Personal',
    'Usuarios',
    'Horarios',
    'Licencias',
    'Asistencia',
  ]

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

    // Filtro por Texto libre
    const txt = filtroTexto.value.trim().toLowerCase()
    if (txt) {
      res = res.filter((e) => {
        const u = e.usuario.toLowerCase()
        const r = e.nombre_responsable.toLowerCase()
        const d = e.descripcion.toLowerCase()
        const ip = e.ip_origen.toLowerCase()
        const a = e.accion.toLowerCase()
        const m = e.modulo.toLowerCase()

        return (
          u.includes(txt) ||
          r.includes(txt) ||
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

    const accesos = list.filter((e) => e.modulo === 'Autenticación').length
    const criticos = list.filter((e) => e.esCritico).length
    const advertencias = list.filter((e) => e.esAdvertencia).length
    const hoy = list.filter((e) => e.fecha_hora.startsWith(hoyStr)).length

    return {
      total: list.length,
      accesos,
      criticos,
      advertencias,
      hoy,
    }
  })

  async function cargarEventos() {
    cargando.value = true
    try {
      eventos.value = await auditoriaService.listarEventos()
    } catch (err) {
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
    auditoriaService.exportarBitacoraCSV(eventosFiltrados.value)
  }

  function limpiarFiltros() {
    filtroModulo.value = 'Todos'
    filtroSeveridad.value = 'Todos'
    filtroTexto.value = ''
  }

  return {
    eventos,
    cargando,
    filtroModulo,
    filtroSeveridad,
    filtroTexto,
    modulosDisponibles,
    eventosFiltrados,
    metricas,
    cargarEventos,
    registrarEvento,
    exportarCSV,
    limpiarFiltros,
  }
})
