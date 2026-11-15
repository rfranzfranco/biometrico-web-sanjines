import { Asistencia } from '../models/Asistencia.js'
import { horarioService } from './horarioService.js'
import { personalService } from './personalService.js'
import { generarMockAsistencias } from '../data/mockData.js'

const STORAGE_KEY_ASISTENCIA = 'biocheck_asistencia_data'

/**
 * Obtiene la fecha de hoy en formato YYYY-MM-DD local.
 */
function getFechaHoyISO() {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Convierte un string de hora HH:mm o HH:mm:ss a minutos desde la medianoche.
 */
function horaAMinutos(horaStr) {
  if (!horaStr) return 0
  const partes = horaStr.split(':')
  const h = parseInt(partes[0], 10) || 0
  const m = parseInt(partes[1], 10) || 0
  return h * 60 + m
}

/**
 * Convierte minutos desde la medianoche a formato HH:mm.
 */
function minutosAHora(minutos) {
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Obtiene el nombre del día en español (Lunes, Martes, etc.) para una fecha dada.
 */
function getNombreDiaSemana(fechaISO) {
  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const d = new Date(`${fechaISO}T12:00:00`)
  return dias[d.getDay()]
}

function cargarMarcacionesPersistidas() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const datos = window.localStorage.getItem(STORAGE_KEY_ASISTENCIA)
      if (datos) {
        const arr = JSON.parse(datos)
        if (Array.isArray(arr) && arr.length > 0) {
          return arr
        }
      }
    }
  } catch (err) {
    console.error('Error al leer asistencias de localStorage:', err)
  }
  const iniciales = generarMockAsistencias()
  guardarMarcacionesPersistidas(iniciales)
  return iniciales
}

function guardarMarcacionesPersistidas(lista) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_ASISTENCIA, JSON.stringify(lista))
    }
  } catch (err) {
    console.error('Error al guardar asistencias en localStorage:', err)
  }
}

/**
 * Módulo de sonido mediante Web Audio API estándar (Cero dependencias y cero latencia).
 */
let audioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioCtx) {
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

export const asistenciaService = {
  getFechaHoyISO,
  getNombreDiaSemana,

  /**
   * Reproduce un acorde armónico o tono de alerta acústico institucional.
   */
  reproducirSonido(tipo = 'exito') {
    try {
      const ctx = getAudioContext()
      if (!ctx) return

      const now = ctx.currentTime
      if (tipo === 'exito') {
        // Tono doble ascendente agradable: Do (523Hz) -> Mi (659Hz)
        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()
        osc1.type = 'sine'
        osc1.frequency.setValueAtTime(523.25, now)
        gain1.gain.setValueAtTime(0.12, now)
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
        osc1.connect(gain1)
        gain1.connect(ctx.destination)
        osc1.start(now)
        osc1.stop(now + 0.22)

        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.type = 'sine'
        osc2.frequency.setValueAtTime(659.25, now + 0.12)
        gain2.gain.setValueAtTime(0.15, now + 0.12)
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.42)
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        osc2.start(now + 0.12)
        osc2.stop(now + 0.42)
      } else if (tipo === 'tolerancia') {
        // Tono cálido simple: Re (587Hz)
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(587.33, now)
        gain.gain.setValueAtTime(0.15, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.35)
      } else {
        // Alerta descendente para atraso, rechazo o duplicación
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(329.63, now)
        osc.frequency.exponentialRampToValueAtTime(261.63, now + 0.3)
        gain.gain.setValueAtTime(0.15, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.32)
      }
    } catch {
      // Ignorar si el navegador no permite audio antes de interacción
    }
  },

  /**
   * Obtiene la lista completa de asistencias, opcionalmente filtrada por fecha.
   */
  async listarMarcaciones(fechaOpcional = null) {
    await new Promise((resolve) => setTimeout(resolve, 40))
    const raw = cargarMarcacionesPersistidas()
    let personalMap = null
    if (raw.some((a) => !a.nombre_funcionario || !a.cargo || !a.ci)) {
      const personal = await personalService.listar()
      personalMap = new Map(personal.map((p) => [p.id_personal, p]))
    }
    const lista = raw.map((a) => {
      if (personalMap && (!a.nombre_funcionario || !a.cargo || !a.ci)) {
        const persona = personalMap.get(Number(a.id_personal))
        if (persona) {
          return new Asistencia({
            ...a,
            nombre_funcionario: a.nombre_funcionario || persona.nombreCompleto,
            ci: a.ci || persona.ci,
            cargo: a.cargo || persona.nombreCargo,
            especialidad: a.especialidad || persona.especialidad,
            item: a.item ?? persona.item,
          })
        }
      }
      return new Asistencia(a)
    })
    if (!fechaOpcional) return lista
    return lista.filter((a) => a.fecha === fechaOpcional)
  },

  /**
   * Evalúa las reglas estrictas de horario y tolerancia antes del registro institucional.
   */
  async validarVentanaHorario(idPersonal, fechaISO, horaStr) {
    const diaSemana = getNombreDiaSemana(fechaISO)
    const programacion = await horarioService.obtenerProgramacionSemanal(idPersonal)
    const diaHorario = programacion.find(
      (d) => d.diaSemana.toLowerCase() === diaSemana.toLowerCase(),
    )

    if (!diaHorario || !diaHorario.esLaboral) {
      return {
        esValido: false,
        motivoRechazo: `Acceso denegado: El funcionario no tiene programación laboral registrada para el día ${diaSemana}.`,
        tipoMarca: 'Rechazado',
      }
    }

    const marcacionesFecha = await this.listarMarcaciones(fechaISO)
    const marcacionesPersona = marcacionesFecha.filter((a) => a.id_personal === Number(idPersonal))

    const entradaExistente = marcacionesPersona.find((a) => a.esEntrada)
    const salidaExistente = marcacionesPersona.find((a) => a.esSalida)

    // Regla 1: Jornada completamente finalizada
    if (entradaExistente && salidaExistente) {
      return {
        esValido: false,
        motivoRechazo: `Jornada completada: Ya registró su Entrada (${entradaExistente.horaFormateada}) y Salida (${salidaExistente.horaFormateada}) para esta fecha.`,
        tipoMarca: 'Completado',
      }
    }

    const minActual = horaAMinutos(horaStr)
    const minEntradaOficial = horaAMinutos(diaHorario.horaEntrada)
    const minSalidaOficial = horaAMinutos(diaHorario.horaSalida)

    const ventanaEntradaInicio = minEntradaOficial - 30
    const ventanaEntradaFin = minEntradaOficial + 60

    const ventanaSalidaInicio = minSalidaOficial - 20

    // Regla 2: Ya tiene entrada registrada
    if (entradaExistente) {
      // Intenta marcar de nuevo durante la ventana de ingreso
      if (minActual <= ventanaEntradaFin) {
        return {
          esValido: false,
          motivoRechazo: `Entrada ya registrada a las ${entradaExistente.horaFormateada} (${entradaExistente.estado_asistencia}). No se permite duplicar la marcación de entrada en la misma fecha.`,
          tipoMarca: 'Entrada Duplicada',
        }
      }

      // Intenta marcar durante horario de clases o recreo escolar
      if (minActual < ventanaSalidaInicio) {
        return {
          esValido: false,
          motivoRechazo: `Marcación bloqueada: El funcionario ya ingresó y se encuentra en jornada de clases o recreo escolar. La salida se habilita a partir de las ${minutosAHora(ventanaSalidaInicio)}.`,
          tipoMarca: 'Bloqueo Horario',
        }
      }

      // Cumple con la ventana de salida
      return {
        esValido: true,
        motivoRechazo: null,
        tipoMarca: 'Salida',
        diaHorario,
      }
    }

    // Regla 3: No tiene entrada registrada
    if (minActual < ventanaEntradaInicio) {
      return {
        esValido: false,
        motivoRechazo: `Marcación anticipada: La ventana de ingreso institucional se habilita a partir de las ${minutosAHora(ventanaEntradaInicio)} (oficial: ${diaHorario.horaEntrada}).`,
        tipoMarca: 'Anticipado',
      }
    }

    // Es una entrada válida
    return {
      esValido: true,
      motivoRechazo: null,
      tipoMarca: 'Entrada',
      diaHorario,
    }
  },

  /**
   * Ejecuta el registro completo de asistencia aplicando las reglas normativas institucionales.
   */
  async registrarAsistencia({
    idPersonal,
    fechaISO = getFechaHoyISO(),
    horaStr = null,
  }) {
    await new Promise((resolve) => setTimeout(resolve, 60))

    // Resolver hora actual si no fue especificada (modo terminal en tiempo real)
    let horaMarcada = horaStr
    if (!horaMarcada) {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const ss = String(now.getSeconds()).padStart(2, '0')
      horaMarcada = `${hh}:${mm}:${ss}`
    } else if (horaMarcada.length === 5) {
      horaMarcada = `${horaMarcada}:00`
    }

    // Obtener datos del funcionario de la nómina
    const funcionarios = await personalService.listar()
    const funcionario = funcionarios.find((p) => p.id_personal === Number(idPersonal))
    if (!funcionario) {
      throw new Error('El funcionario seleccionado no existe en la nómina escolar.')
    }

    // Validar ventanas de horario
    const validacion = await this.validarVentanaHorario(idPersonal, fechaISO, horaMarcada)
    if (!validacion.esValido) {
      return {
        success: false,
        esRechazado: true,
        tipoMarca: validacion.tipoMarca,
        motivoRechazo: validacion.motivoRechazo,
        funcionario,
      }
    }

    const { tipoMarca, diaHorario } = validacion
    const minMarcado = horaAMinutos(horaMarcada)
    let estadoAsistencia
    let minutosAtraso
    let observaciones

    if (tipoMarca === 'Entrada') {
      const minEntradaOficial = horaAMinutos(diaHorario.horaEntrada)
      const tolerancia = diaHorario.toleranciaMinutos || 5
      const limiteTolerancia = minEntradaOficial + tolerancia

      if (minMarcado <= minEntradaOficial) {
        estadoAsistencia = 'Puntual'
        minutosAtraso = 0
        observaciones = `Ingreso puntual reglamentario (${diaHorario.horaEntrada})`
      } else if (minMarcado <= limiteTolerancia) {
        estadoAsistencia = 'Tolerancia'
        minutosAtraso = minMarcado - minEntradaOficial
        observaciones = `Ingreso con tolerancia de ${minutosAtraso} min (Límite: ${tolerancia} min)`
      } else {
        estadoAsistencia = 'Atraso'
        minutosAtraso = minMarcado - limiteTolerancia
        observaciones = `Atraso de ${minutosAtraso} min excediendo margen de tolerancia reglamentaria`
      }
    } else {
      // Salida
      estadoAsistencia = 'Puntual'
      minutosAtraso = 0
      const minSalidaOficial = horaAMinutos(diaHorario.horaSalida)
      if (minMarcado < minSalidaOficial) {
        const minAntes = minSalidaOficial - minMarcado
        observaciones = `Salida antes de hora oficial (${diaHorario.horaSalida}, ${minAntes} min antes)`
      } else {
        observaciones = `Salida regular de jornada escolar (${diaHorario.horaSalida})`
      }
    }

    const lista = cargarMarcacionesPersistidas()
    const nextId = lista.reduce((max, a) => Math.max(max, a.id_asistencia || 0), 0) + 1

    const nuevoRegistroRaw = {
      id_asistencia: nextId,
      id_personal: funcionario.id_personal,
      id_horario: diaHorario ? diaHorario.idHorario : null,
      fecha: fechaISO,
      hora_marcada: horaMarcada,
      tipo_marca: tipoMarca,
      minutos_atraso: minutosAtraso,
      estado_asistencia: estadoAsistencia,
      observaciones,
      nombre_funcionario: funcionario.nombreCompleto,
      ci: funcionario.ci,
      cargo: funcionario.nombreCargo,
      especialidad: funcionario.especialidad || '',
      item: funcionario.item || null,
    }

    lista.unshift(nuevoRegistroRaw)
    guardarMarcacionesPersistidas(lista)

    return {
      success: true,
      esRechazado: false,
      asistencia: new Asistencia(nuevoRegistroRaw),
      funcionario,
    }
  },

  /**
   * Consolida las marcaciones de un día en una sola fila por funcionario (Entrada y Salida).
   */
  async obtenerJornadasConsolidadas(fechaISO = getFechaHoyISO()) {
    const marcaciones = await this.listarMarcaciones(fechaISO)
    const mapa = new Map()

    for (const m of marcaciones) {
      if (!mapa.has(m.id_personal)) {
        mapa.set(m.id_personal, {
          id_personal: m.id_personal,
          fecha: m.fecha,
          nombre_funcionario: m.nombre_funcionario,
          ci: m.ci,
          cargo: m.cargo,
          especialidad: m.especialidad,
          item: m.item,
          entrada: null,
          salida: null,
        })
      }
      const j = mapa.get(m.id_personal)
      if (m.esEntrada && !j.entrada) {
        j.entrada = m
      } else if (m.esSalida && !j.salida) {
        j.salida = m
      }
    }

    return Array.from(mapa.values())
  },

  /**
   * Obtiene métricas estadísticas de la jornada especificada.
   */
  async obtenerMetricasJornada(fechaISO = getFechaHoyISO()) {
    const marcaciones = await this.listarMarcaciones(fechaISO)
    const entradas = marcaciones.filter((m) => m.esEntrada)
    const salidas = marcaciones.filter((m) => m.esSalida)

    const puntuales = entradas.filter((m) => m.esPuntual).length
    const atrasos = entradas.filter((m) => m.esAtraso || m.esTolerancia).length

    return {
      totalJornadas: entradas.length,
      totalPuntuales: puntuales,
      totalAtrasos: atrasos,
      totalSalidas: salidas.length,
    }
  },

  /**
   * Restablece las marcaciones al lote semilla predeterminado.
   */
  async restablecerDatosSemilla() {
    const iniciales = generarMockAsistencias()
    guardarMarcacionesPersistidas(iniciales)
    return iniciales.map((a) => new Asistencia(a))
  },
}
