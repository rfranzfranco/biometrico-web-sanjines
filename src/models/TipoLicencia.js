/**
 * Catálogo Oficial de Tipos de Justificación y Licencias
 * Conforme a la R.M. 001 y el Reglamento del Escalafón del Magisterio Fiscal Boliviano.
 */
export class TipoLicencia {
  static TIPOS = {
    ENFERMEDAD: {
      id: 1,
      codigo: 'MED',
      nombre: 'Baja Médica / Enfermedad',
      descripcion: 'Atención médica o reposo prescrito por la Caja Nacional de Salud (CNS) o médico tratante.',
      diasSugeridos: null,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Certificado Médico CNS / Formulario AVC-04',
      badgeColor: 'badge-error text-white',
      icono: 'HeartPulse',
    },
    COMISION: {
      id: 2,
      codigo: 'COM',
      nombre: 'Comisión Oficial de Servicios',
      descripcion: 'Convocatorias distritales, departamentales, eventos pedagógicos, científicos o deportivos del Ministerio.',
      diasSugeridos: null,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Memorándum de Comisión / Circular Distrital',
      badgeColor: 'badge-info text-white',
      icono: 'Briefcase',
    },
    DUELO: {
      id: 3,
      codigo: 'DUE',
      nombre: 'Licencia por Duelo / Luto',
      descripcion: 'Fallecimiento de cónyuge, padres o hijos (3 días hábiles normativos según normativa laboral).',
      diasSugeridos: 3,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Certificado de Defunción',
      badgeColor: 'badge-neutral text-white',
      icono: 'Feather',
    },
    MATERNIDAD_PATERNIDAD: {
      id: 4,
      codigo: 'MAT',
      nombre: 'Maternidad / Paternidad',
      descripcion: 'Baja pre y post-natal materna o 3 días hábiles de licencia por paternidad remunerada.',
      diasSugeridos: null,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Baja Médica CNS / Certificado de Nacimiento',
      badgeColor: 'badge-secondary text-white',
      icono: 'Baby',
    },
    ASUNTOS_PARTICULARES: {
      id: 5,
      codigo: 'PER',
      nombre: 'Asuntos Particulares',
      descripcion: 'Permiso personal normado por reglamento escolar (hasta 2 días continuos, máximo 6 días al año).',
      diasSugeridos: 2,
      requiereDocumento: false,
      tipoDocumentoRequerido: 'Nota de Solicitud Formal',
      badgeColor: 'badge-warning text-white',
      icono: 'CalendarClock',
    },
    MATRIMONIO: {
      id: 6,
      codigo: 'MTM',
      nombre: 'Licencia por Matrimonio',
      descripcion: 'Permiso de 3 días hábiles con goce de haberes conforme a la normativa laboral.',
      diasSugeridos: 3,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Certificado de Matrimonio',
      badgeColor: 'badge-primary text-white',
      icono: 'HeartHandshake',
    },
    CAPACITACION: {
      id: 7,
      codigo: 'CAP',
      nombre: 'Capacitación Pedagógica',
      descripcion: 'Talleres oficiales UNEFCO, PROFOCOM o cursos de actualización docente autorizados.',
      diasSugeridos: 1,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Convocatoria Oficial / Constancia de Asistencia',
      badgeColor: 'badge-accent text-white',
      icono: 'GraduationCap',
    },
  }

  static getLista() {
    return Object.values(TipoLicencia.TIPOS)
  }

  static obtenerPorId(id) {
    const num = Number(id)
    return Object.values(TipoLicencia.TIPOS).find((t) => t.id === num) || TipoLicencia.TIPOS.ASUNTOS_PARTICULARES
  }

  static obtenerPorCodigo(codigo) {
    const cod = String(codigo || '').trim().toUpperCase()
    return Object.values(TipoLicencia.TIPOS).find((t) => t.codigo === cod) || TipoLicencia.TIPOS.ASUNTOS_PARTICULARES
  }
}
