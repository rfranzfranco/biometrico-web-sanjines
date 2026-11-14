import { PlanillaMes } from '../models/PlanillaMes.js'
import { personalService } from './personalService.js'
import { justificacionService } from './justificacionService.js'

const MESES = [
  { id: 1, nombre: 'Enero', diasHabiles: 21 },
  { id: 2, nombre: 'Febrero', diasHabiles: 20 },
  { id: 3, nombre: 'Marzo', diasHabiles: 22 },
  { id: 4, nombre: 'Abril', diasHabiles: 21 },
  { id: 5, nombre: 'Mayo', diasHabiles: 20 },
  { id: 6, nombre: 'Junio', diasHabiles: 21 },
  { id: 7, nombre: 'Julio', diasHabiles: 15 }, // Receso invernal
  { id: 8, nombre: 'Agosto', diasHabiles: 21 },
  { id: 9, nombre: 'Septiembre', diasHabiles: 22 },
  { id: 10, nombre: 'Octubre', diasHabiles: 22 },
  { id: 11, nombre: 'Noviembre', diasHabiles: 21 },
  { id: 12, nombre: 'Diciembre', diasHabiles: 10 }, // Cierre de gestión
]

export const reporteService = {
  getMeses() {
    return MESES
  },

  getMesInfo(idMes) {
    const num = Number(idMes)
    return MESES.find((m) => m.id === num) || MESES[10] // Noviembre por defecto
  },

  /**
   * Genera la consolidación de la planilla mensual de asistencia institucional
   */
  async generarPlanillaMes(mes = 11, gestion = 2026) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const personal = await personalService.listar()
    const justificaciones = await justificacionService.listarTodas()
    const mesInfo = this.getMesInfo(mes)
    const diasHabiles = mesInfo.diasHabiles

    // Generar consolidación consistente y representativa por funcionario
    const planilla = personal.map((p) => {
      const idPersonal = Number(p.id_personal)

      // Identificar licencias aprobadas en este mes para el funcionario
      const mesStr = String(mes).padStart(2, '0')
      const licenciasEnMes = justificaciones.filter((j) => {
        return (
          j.id_personal === idPersonal &&
          j.esAprobada &&
          (j.fecha_inicio.startsWith(`${gestion}-${mesStr}`) ||
            j.fecha_fin.startsWith(`${gestion}-${mesStr}`))
        )
      })

      const diasLicencia = licenciasEnMes.reduce((acc, j) => acc + (j.dias_solicitados || 1), 0)

      // Variación demostrativa realista según perfil institucional
      let puntuales
      let tolerancias = 0
      let atrasos = 0
      let minutosAtraso = 0
      const faltas = 0

      if (idPersonal === 1) {
        // Directora (Betty Cortez Choque): Asistencia impecable
        puntuales = diasHabiles - diasLicencia
        tolerancias = 0
        atrasos = 0
        minutosAtraso = 0
      } else if (idPersonal === 29) {
        // Secretario (Florentino Marza Martinez): Muy puntual, 1 tolerancia
        tolerancias = 1
        puntuales = diasHabiles - diasLicencia - tolerancias
      } else if (idPersonal === 25) {
        // Admin / Regente (Iran Anacely Flores Melendres): 2 tolerancias, 1 atraso leve
        tolerancias = 2
        atrasos = 1
        minutosAtraso = 8
        puntuales = diasHabiles - diasLicencia - tolerancias - atrasos
      } else if (idPersonal === 2) {
        // Docente demo (Carmen Antonieta Mamani Lima): 2 tolerancias, 2 atrasos
        tolerancias = 2
        atrasos = 2
        minutosAtraso = 26
        puntuales = diasHabiles - diasLicencia - tolerancias - atrasos
      } else if (idPersonal === 4) {
        // Docente (Marisol Ocaña Colque): Licencia médica de 5 días en mockJustificaciones
        const diasEfectivos = diasHabiles - diasLicencia
        tolerancias = 1
        puntuales = diasEfectivos - tolerancias
      } else {
        // Resto del plantel
        const seed = (idPersonal * 7 + mes) % 10
        if (seed === 0) {
          atrasos = 1
          minutosAtraso = 12
        } else if (seed === 1) {
          tolerancias = 2
        } else if (seed === 2) {
          tolerancias = 1
          atrasos = 1
          minutosAtraso = 15
        }
        puntuales = Math.max(0, diasHabiles - diasLicencia - tolerancias - atrasos)
      }

      const diasAsistidos = puntuales + tolerancias + atrasos
      const porcentaje = Math.min(
        100,
        Math.round(((diasAsistidos + diasLicencia) / diasHabiles) * 100),
      )

      let estadoCierre = 'Conforme'
      let observaciones = 'Cumplimiento regular satisfactorio'

      if (diasLicencia > 0) {
        observaciones = `Licencia autorizada computada (${diasLicencia} d)`
      }

      if (minutosAtraso > 20) {
        estadoCierre = 'Observado'
        observaciones = `Atraso acumulado computable: ${minutosAtraso} min`
      }

      if (faltas > 0) {
        estadoCierre = 'Observado'
        observaciones = `Falta injustificada registrada (${faltas})`
      }

      return new PlanillaMes({
        id_personal: idPersonal,
        funcionario: p,
        mes,
        nombre_mes: mesInfo.nombre,
        gestion,
        dias_habiles: diasHabiles,
        dias_asistidos: diasAsistidos,
        puntuales,
        tolerancias,
        atrasos,
        minutos_atraso_total: minutosAtraso,
        licencias_autorizadas: diasLicencia,
        faltas_injustificadas: faltas,
        porcentaje_asistencia: porcentaje,
        estado_cierre: estadoCierre,
        observaciones,
      })
    })

    return planilla
  },

  /**
   * Genera el extracto detallado día a día de un funcionario específico en el mes
   */
  async obtenerExtractoDetallado(idPersonal, mes = 11, gestion = 2026) {
    await new Promise((resolve) => setTimeout(resolve, 100))
    const funcionario = await personalService.obtenerPorId(idPersonal)
    const justificaciones = await justificacionService.listarPorFuncionario(idPersonal)
    const mesInfo = this.getMesInfo(mes)

    const mesStr = String(mes).padStart(2, '0')
    const diasEnMes = new Date(gestion, mes, 0).getDate()
    const registros = []

    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

    for (let dia = 1; dia <= diasEnMes; dia++) {
      const diaStr = String(dia).padStart(2, '0')
      const fechaISO = `${gestion}-${mesStr}-${diaStr}`
      const fechaObj = new Date(`${fechaISO}T12:00:00`)
      const numDiaSemana = fechaObj.getDay()

      // Omitir sábados y domingos para el calendario escolar regular
      if (numDiaSemana === 0 || numDiaSemana === 6) continue

      const nombreDia = diasSemana[numDiaSemana]

      // Verificar si hay licencia aprobada en esta fecha
      const licencia = justificaciones.find(
        (j) => j.esAprobada && j.fecha_inicio <= fechaISO && fechaISO <= j.fecha_fin,
      )

      let estadoEntrada = 'Puntual'
      let horaEntrada
      let horaSalida = '12:35'
      let minutosAtraso = 0
      let observacion = 'Ingreso oficial regular'

      if (licencia) {
        estadoEntrada = 'Licencia'
        horaEntrada = '-'
        horaSalida = '-'
        const codigoLic = licencia.tipo_licencia?.codigo ? ` (${licencia.tipo_licencia.codigo})` : ''
        observacion = `${licencia.tipo_licencia?.nombre || 'Licencia'}${codigoLic}`
      } else {
        // Variación demostrativa por día
        const hash = (idPersonal * 13 + dia * 7) % 25
        if (hash === 1) {
          estadoEntrada = 'Tolerancia'
          horaEntrada = '08:03'
          minutosAtraso = 3
          observacion = 'Tolerancia 3 min'
        } else if (hash === 2) {
          estadoEntrada = 'Atraso'
          horaEntrada = '08:18'
          minutosAtraso = 18
          observacion = 'Atraso 18 min'
        } else if (hash === 3) {
          horaEntrada = '07:48'
        } else {
          horaEntrada = '07:54'
        }
      }

      registros.push({
        fecha: fechaISO,
        dia: nombreDia,
        diaSemana: nombreDia,
        horarioOficial: '08:00 - 12:30',
        horaEntrada,
        estadoEntrada,
        estado: estadoEntrada,
        horaSalida,
        minutosAtraso,
        observacion,
      })
    }

    const licencias = registros.filter((r) => r.estado === 'Licencia').length
    const diasTrabajados = registros.filter(
      (r) => r.estado !== 'Licencia' && r.estado !== 'Falta' && r.estado !== 'Libre',
    ).length
    const minutosAtrasoTotal = registros.reduce((acc, r) => acc + (r.minutosAtraso || 0), 0)
    const diasConCumplimiento = registros.filter(
      (r) => r.estado === 'Puntual' || r.estado === 'Tolerancia' || r.estado === 'Licencia',
    ).length
    const porcentaje =
      registros.length > 0 ? Math.round((diasConCumplimiento / registros.length) * 100) : 100

    return {
      funcionario,
      mes: mesInfo.nombre,
      gestion,
      diasTrabajados,
      porcentaje,
      minutosAtraso: minutosAtrasoTotal,
      licencias,
      dias: registros,
      registros,
    }
  },

  /**
   * Exporta la planilla mensual en formato CSV con codificación UTF-8 compatible con Excel.
   */
  exportarPlanillaCSV(planillaArray, nombreMes, gestion) {
    const cabeceras = [
      'Funcionario Escolar',
      'Cargo',
      'CI',
      'RDA',
      'Carga Horaria Mensual',
      'Días Hábiles',
      'Días Asistidos',
      'Puntuales',
      'Tolerancias',
      'Atrasos',
      'Minutos Atraso Total',
      'Licencias Computadas',
      'Faltas',
      'Cumplimiento %',
      'Estado de Cierre',
      'Observaciones',
    ]

    const filas = planillaArray.map((p) => [
      `"${p.funcionario?.nombreCompleto || ''}"`,
      `"${p.funcionario?.cargo?.nombre_cargo || ''}"`,
      `"${p.funcionario?.ci || ''}"`,
      `"${p.funcionario?.rda || ''}"`,
      p.funcionario?.carga_horaria || 88,
      p.dias_habiles,
      p.dias_asistidos,
      p.puntuales,
      p.tolerancias,
      p.atrasos,
      p.minutos_atraso_total,
      p.licencias_autorizadas,
      p.faltas_injustificadas,
      `${p.porcentaje_asistencia}%`,
      `"${p.estado_cierre}"`,
      `"${p.observaciones}"`,
    ])

    const csvContent =
      '\uFEFF' + [cabeceras.join(','), ...filas.map((f) => f.join(','))].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.setAttribute('href', url)
    enlace.setAttribute('download', `Planilla_Asistencia_${nombreMes}_${gestion}_Sanjines1.csv`)
    document.body.appendChild(enlace)
    enlace.click()
    document.body.removeChild(enlace)
    URL.revokeObjectURL(url)
  },
}
