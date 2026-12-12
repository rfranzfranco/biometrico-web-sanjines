import { apiClient } from '../utils/apiClient.js'
import { Auditoria } from '../models/Auditoria.js'
import { mockAuditorias, mockUsuariosDemo } from '../data/mockData.js'

const ES_ENTORNO_PRUEBA = import.meta.env.MODE === 'test'

const adminDemo = mockUsuariosDemo.find((u) => u.usuario === 'admin@sanjines1.edu.bo')?.datos
const ADMIN_RESPONSABLE_DEFECTO = adminDemo
  ? `${adminDemo.nombres} ${adminDemo.apellidos}`.trim()
  : 'Administrador del Sistema'

const STORAGE_KEY = 'biocheck_auditoria_data'

function cargarDatosTest() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const guardado = window.localStorage.getItem(STORAGE_KEY)
      if (guardado) {
        const arr = JSON.parse(guardado)
        if (Array.isArray(arr) && arr.length > 0) {
          return arr
        }
      }
    }
  } catch (err) {
    console.error('Error al leer auditoría en entorno de prueba:', err)
  }
  return [...mockAuditorias]
}

function guardarDatosTest(datos) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos))
    }
  } catch (err) {
    console.error('Error al persistir auditoría en entorno de prueba:', err)
  }
}

function escaparCeldaCSV(valor) {
  return `"${String(valor ?? '').replace(/"/g, '""')}"`
}

export const auditoriaService = {
  /**
   * Lista los eventos de la bitácora inmutable t_auditoria (GET /api/auditoria).
   */
  async listarEventos(filtros = {}) {
    if (!ES_ENTORNO_PRUEBA) {
      const query = {}
      if (filtros.modulo && filtros.modulo !== 'Todos') query.modulo = filtros.modulo
      if (filtros.severidad && filtros.severidad !== 'Todos') query.severidad = filtros.severidad
      if (filtros.accion && filtros.accion !== 'Todos') query.accion = filtros.accion
      if (filtros.q && String(filtros.q).trim()) query.q = String(filtros.q).trim()
      if (filtros.desde) query.desde = filtros.desde
      if (filtros.hasta) query.hasta = filtros.hasta
      query.limit = Number(filtros.limit) || 500

      const resp = await apiClient.get('/auditoria', { query })
      const lista = Array.isArray(resp?.data) ? resp.data : []
      return lista.map((item) => new Auditoria(item))
    }

    await new Promise((resolve) => setTimeout(resolve, 40))
    const raw = cargarDatosTest()
    let instancias = raw.map((item) => new Auditoria(item))

    if (filtros.desde) {
      instancias = instancias.filter((e) => e.fecha_hora.slice(0, 10) >= filtros.desde)
    }
    if (filtros.hasta) {
      instancias = instancias.filter((e) => e.fecha_hora.slice(0, 10) <= filtros.hasta)
    }

    instancias.sort((a, b) => b.fecha_hora.localeCompare(a.fecha_hora))
    return instancias
  },

  /**
   * Obtiene métricas globales y catálogo real de módulos (GET /api/auditoria/resumen).
   */
  async obtenerResumen() {
    if (!ES_ENTORNO_PRUEBA) {
      const resp = await apiClient.get('/auditoria/resumen')
      const r = resp?.data || {}
      return {
        total: Number(r.total || 0),
        info: Number(r.info || 0),
        advertencia: Number(r.advertencia || 0),
        critico: Number(r.critico || 0),
        accesos: Number(r.accesos || 0),
        modulos: Array.isArray(r.modulos) ? r.modulos : [],
      }
    }

    const raw = cargarDatosTest().map((item) => new Auditoria(item))
    const modulos = [...new Set(raw.map((e) => e.modulo).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'es'),
    )
    return {
      total: raw.length,
      info: raw.filter((e) => e.esInformativo).length,
      advertencia: raw.filter((e) => e.esAdvertencia).length,
      critico: raw.filter((e) => e.esCritico).length,
      accesos: raw.filter((e) => e.modulo === 'Autenticación').length,
      modulos,
    }
  },

  /**
   * En producción la bitácora es inmutable y solo el servidor registra eventos.
   * Se conserva únicamente para compatibilidad de pruebas unitarias.
   */
  async registrarEvento({
    usuario = 'admin',
    nombreResponsable = ADMIN_RESPONSABLE_DEFECTO,
    rol = 'Administrador',
    modulo = 'Sistema',
    accion = 'Operación',
    descripcion = '',
    ipOrigen = '127.0.0.1',
    nivelSeveridad = 'Info',
  }) {
    const d = new Date()
    const fechaHora = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`

    if (!ES_ENTORNO_PRUEBA) {
      return new Auditoria({
        fecha_hora: fechaHora,
        usuario,
        nombre_responsable: nombreResponsable,
        rol,
        modulo,
        accion,
        descripcion: descripcion.trim(),
        ip_origen: ipOrigen,
        nivel_severidad: nivelSeveridad,
      })
    }

    const raw = cargarDatosTest()
    const nuevoId =
      raw.length > 0 ? Math.max(...raw.map((x) => Number(x.id_auditoria) || 0)) + 1 : 1

    const nuevoItem = {
      id_auditoria: nuevoId,
      fecha_hora: fechaHora,
      usuario,
      nombre_responsable: nombreResponsable,
      rol,
      modulo,
      accion,
      descripcion: descripcion.trim(),
      ip_origen: ipOrigen,
      nivel_severidad: nivelSeveridad,
    }

    raw.unshift(nuevoItem)
    guardarDatosTest(raw)
    return new Auditoria(nuevoItem)
  },

  /**
   * Exporta los eventos visibles en formato CSV UTF-8 con BOM para respaldo externo.
   */
  exportarBitacoraCSV(eventos) {
    const cabeceras = [
      'ID',
      'Fecha y Hora',
      'Usuario',
      'Responsable',
      'Rol Institucional',
      'Módulo Afectado',
      'Acción',
      'Detalle del Evento',
      'IP de Conexión',
      'Nivel de Severidad',
    ]

    const filas = eventos.map((e) => [
      escaparCeldaCSV(e.id_auditoria),
      escaparCeldaCSV(e.fecha_hora),
      escaparCeldaCSV(e.usuario),
      escaparCeldaCSV(e.nombre_responsable),
      escaparCeldaCSV(e.rol),
      escaparCeldaCSV(e.modulo),
      escaparCeldaCSV(e.accion),
      escaparCeldaCSV(e.descripcion),
      escaparCeldaCSV(e.ip_origen),
      escaparCeldaCSV(e.nivel_severidad),
    ])

    const csvContent =
      '\uFEFF' + [cabeceras.map(escaparCeldaCSV).join(','), ...filas.map((f) => f.join(','))].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.setAttribute('href', url)
    enlace.setAttribute('download', `Bitacora_Auditoria_Sanjines_${Date.now()}.csv`)
    document.body.appendChild(enlace)
    enlace.click()
    document.body.removeChild(enlace)
    URL.revokeObjectURL(url)
  },
}
