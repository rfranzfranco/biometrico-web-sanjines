import { Auditoria } from '../models/Auditoria.js'
import { mockAuditorias, mockUsuariosDemo } from '../data/mockData.js'

const adminDemo = mockUsuariosDemo.find((u) => u.usuario === 'admin')?.datos
const ADMIN_RESPONSABLE_DEFECTO = adminDemo
  ? `${adminDemo.nombres} ${adminDemo.apellidos}`.trim()
  : 'Administrador del Sistema'

const STORAGE_KEY = 'biocheck_auditoria_data'

function cargarDatosPersistidos() {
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
    console.error('Error al leer auditoría de localStorage:', err)
  }
  return [...mockAuditorias]
}

function guardarDatosPersistidos(datos) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos))
    }
  } catch (err) {
    console.error('Error al persistir auditoría en localStorage:', err)
  }
}

export const auditoriaService = {
  /**
   * Lista todos los eventos de auditoría ordenados cronológicamente
   */
  async listarEventos() {
    await new Promise((resolve) => setTimeout(resolve, 80))
    const raw = cargarDatosPersistidos()
    const instancias = raw.map((item) => new Auditoria(item))
    instancias.sort((a, b) => b.fecha_hora.localeCompare(a.fecha_hora))
    return instancias
  },

  /**
   * Registra un nuevo evento en la bitácora institucional
   */
  async registrarEvento({
    usuario = 'admin',
    nombreResponsable = ADMIN_RESPONSABLE_DEFECTO,
    rol = 'Administrador',
    modulo = 'Sistema',
    accion = 'Operación',
    descripcion = '',
    ipOrigen = '192.168.1.15 (Terminal Secretaría)',
    nivelSeveridad = 'Info',
  }) {
    const raw = cargarDatosPersistidos()
    const nuevoId =
      raw.length > 0 ? Math.max(...raw.map((x) => Number(x.id_auditoria) || 0)) + 1 : 1

    const d = new Date()
    const fechaHora = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`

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
    guardarDatosPersistidos(raw)
    return new Auditoria(nuevoItem)
  },

  /**
   * Exporta la bitácora en formato CSV UTF-8 para respaldo externo
   */
  exportarBitacoraCSV(eventos) {
    const cabeceras = [
      'Fecha y Hora',
      'Usuario',
      'Responsable',
      'Rol Institucional',
      'Módulo Afectado',
      'Acción',
      'Detalle del Evento',
      'IP / Terminal Origen',
      'Nivel de Severidad',
    ]

    const filas = eventos.map((e) => [
      `"${e.fecha_hora}"`,
      `"${e.usuario}"`,
      `"${e.nombre_responsable}"`,
      `"${e.rol}"`,
      `"${e.modulo}"`,
      `"${e.accion}"`,
      `"${e.descripcion.replace(/"/g, '""')}"`,
      `"${e.ip_origen}"`,
      `"${e.nivel_severidad}"`,
    ])

    const csvContent =
      '\uFEFF' + [cabeceras.join(','), ...filas.map((f) => f.join(','))].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.setAttribute('href', url)
    enlace.setAttribute('download', `Bitacora_Auditoria_Seguridad_${Date.now()}.csv`)
    document.body.appendChild(enlace)
    enlace.click()
    document.body.removeChild(enlace)
    URL.revokeObjectURL(url)
  },
}
