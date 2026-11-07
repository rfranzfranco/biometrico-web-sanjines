/**
 * Entidad Asistencia según el Modelo Conceptual de UWE y esquema institucional t_asistencia.
 */
export class Asistencia {
  constructor({
    id_asistencia = 0,
    id_personal = 0,
    id_horario = null,
    fecha = new Date().toISOString().slice(0, 10),
    hora_marcada = '08:00:00',
    tipo_marca = 'Entrada', // 'Entrada' | 'Salida'
    minutos_atraso = 0,
    estado_asistencia = 'Puntual', // 'Puntual' | 'Tolerancia' | 'Atraso'
    observaciones = '',
    nombre_funcionario = '',
    ci = '',
    cargo = '',
    especialidad = '',
    item = null,
  } = {}) {
    this.id_asistencia = Number(id_asistencia)
    this.id_personal = Number(id_personal)
    this.id_horario = id_horario ? Number(id_horario) : null
    this.fecha = String(fecha)
    this.hora_marcada = String(hora_marcada)
    this.tipo_marca = String(tipo_marca)
    this.minutos_atraso = Number(minutos_atraso)
    this.estado_asistencia = String(estado_asistencia)
    this.observaciones = String(observaciones)
    this.nombre_funcionario = String(nombre_funcionario)
    this.ci = String(ci)
    this.cargo = String(cargo)
    this.especialidad = String(especialidad)
    this.item = item ? Number(item) : null
  }

  get esEntrada() {
    return this.tipo_marca.toLowerCase() === 'entrada'
  }

  get esSalida() {
    return this.tipo_marca.toLowerCase() === 'salida'
  }

  get esPuntual() {
    return this.estado_asistencia.toLowerCase() === 'puntual'
  }

  get esTolerancia() {
    return this.estado_asistencia.toLowerCase() === 'tolerancia'
  }

  get esAtraso() {
    return this.estado_asistencia.toLowerCase() === 'atraso'
  }

  get horaFormateada() {
    if (!this.hora_marcada) return '--:--'
    const partes = this.hora_marcada.split(':')
    return `${partes[0].padStart(2, '0')}:${partes[1].padStart(2, '0')}`
  }

  get horaConSegundos() {
    if (!this.hora_marcada) return '--:--:--'
    const partes = this.hora_marcada.split(':')
    const seg = partes[2] ? partes[2].padStart(2, '0') : '00'
    return `${partes[0].padStart(2, '0')}:${partes[1].padStart(2, '0')}:${seg}`
  }

  get iniciales() {
    if (!this.nombre_funcionario) return 'FS'
    const partes = this.nombre_funcionario.trim().split(/\s+/)
    if (partes.length >= 2) {
      return `${partes[0][0]}${partes[1][0]}`.toUpperCase()
    }
    return partes[0].slice(0, 2).toUpperCase()
  }

  get detalleAtrasoTexto() {
    if (this.esSalida) {
      return 'Salida Regular'
    }
    if (this.esPuntual) {
      return 'Puntual'
    }
    if (this.esTolerancia) {
      return `Tolerancia (${this.minutos_atraso}m)`
    }
    return `Atraso (${this.minutos_atraso} min)`
  }

  get badgeColorClass() {
    if (this.esSalida) return 'badge-info'
    if (this.esPuntual) return 'badge-success'
    if (this.esTolerancia) return 'badge-warning'
    return 'badge-error'
  }

  get badgeTextClass() {
    if (this.esSalida) return 'text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
    if (this.esPuntual) return 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
    if (this.esTolerancia) return 'text-amber-800 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
    return 'text-rose-700 bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
  }
}
