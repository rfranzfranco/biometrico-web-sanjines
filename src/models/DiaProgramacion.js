/**
 * Modelo de apoyo para la programación semanal por día y cálculo pedagógico curricular.
 * Adaptado a la estructura curricular boliviana (bloques de 45 min, receso y tolerancias).
 */
export class DiaProgramacion {
  constructor({
    diaSemana = 'Lunes',
    esLaboral = true,
    horaEntrada = '08:00',
    horaSalida = '12:30',
    idTurno = 1,
    nombreTurno = 'Mañana',
    toleranciaMinutos = 5,
    idAsignacion = null,
    idHorario = null,
  } = {}) {
    this.diaSemana = String(diaSemana)
    this.esLaboral = Boolean(esLaboral)
    this.horaEntrada = String(horaEntrada || '08:00')
    this.horaSalida = String(horaSalida || '12:30')
    this.idTurno = Number(idTurno)
    this.nombreTurno = String(nombreTurno)
    this.toleranciaMinutos = Number(toleranciaMinutos)
    this.idAsignacion = idAsignacion !== null ? Number(idAsignacion) : null
    this.idHorario = idHorario !== null ? Number(idHorario) : null
  }

  static parseMinutos(hhmm) {
    if (!hhmm || typeof hhmm !== 'string') return 0
    const [h, m] = hhmm.split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }

  get resumenPeriodos() {
    if (!this.esLaboral) return 'Día Libre'

    const entradaMin = DiaProgramacion.parseMinutos(this.horaEntrada)
    const salidaMin = DiaProgramacion.parseMinutos(this.horaSalida)

    if (this.nombreTurno.toLowerCase() === 'mañana') {
      if (entradaMin > 12 * 60) {
        return 'Incongruencia: Entrada > 12:00'
      }
      if (salidaMin > 13 * 60) {
        return 'Incongruencia: Salida > 13:00'
      }
    } else if (this.nombreTurno.toLowerCase() === 'tarde') {
      if (entradaMin < 12 * 60 + 30) {
        return 'Incongruencia: Entrada < 12:30'
      }
    }

    if (salidaMin <= entradaMin) {
      return 'Incongruencia: Salida ≤ Entrada'
    }

    const minutos = salidaMin - entradaMin
    const periodosAprox = Math.round(minutos / 45)
    const horas = Math.floor(minutos / 60)
    const minsRestantes = minutos % 60

    if (minutos === 270) {
      return '6 períodos (4h 30m)'
    }

    const duracionTexto =
      horas > 0
        ? minsRestantes > 0
          ? `${horas}h ${minsRestantes}m`
          : `${horas}h`
        : `${minsRestantes}m`

    if (periodosAprox <= 1) {
      return `1 período (${duracionTexto})`
    } else {
      return `~${periodosAprox} períodos (${duracionTexto})`
    }
  }

  get tieneIncongruencia() {
    if (!this.esLaboral) return false
    return this.resumenPeriodos.startsWith('Incongruencia')
  }

  get presetOpcion() {
    if (!this.esLaboral) return 'libre'
    const entrada = this.horaEntrada
    const salida = this.horaSalida
    if (entrada === '08:00' && salida === '12:30') return 'completo'
    if (entrada === '08:00' && salida === '09:30') return 'p1_p2'
    if (entrada === '08:00' && salida === '10:00') return 'hasta_recreo'
    if ((entrada === '10:15' || entrada === '10:30') && salida === '12:30') return 'post_recreo'
    if (this.nombreTurno.toLowerCase() === 'tarde') {
      if (entrada === '13:30' && salida === '18:00') return 'completo_tarde'
    }
    return 'personalizado'
  }

  aplicarPreset(preset, duracionRecreo = '15') {
    if (preset === 'libre') {
      this.esLaboral = false
      return
    }
    this.esLaboral = true
    if (preset === 'completo') {
      this.horaEntrada = '08:00'
      this.horaSalida = '12:30'
    } else if (preset === 'p1_p2') {
      this.horaEntrada = '08:00'
      this.horaSalida = '09:30'
    } else if (preset === 'hasta_recreo') {
      this.horaEntrada = '08:00'
      this.horaSalida = '10:00'
    } else if (preset === 'post_recreo') {
      this.horaEntrada = duracionRecreo && duracionRecreo.includes('30') ? '10:30' : '10:15'
      this.horaSalida = '12:30'
    } else if (preset === 'completo_tarde') {
      this.horaEntrada = '13:30'
      this.horaSalida = '18:00'
    }
  }

  clonar() {
    return new DiaProgramacion({
      diaSemana: this.diaSemana,
      esLaboral: this.esLaboral,
      horaEntrada: this.horaEntrada,
      horaSalida: this.horaSalida,
      idTurno: this.idTurno,
      nombreTurno: this.nombreTurno,
      toleranciaMinutos: this.toleranciaMinutos,
      idAsignacion: this.idAsignacion,
      idHorario: this.idHorario,
    })
  }
}
