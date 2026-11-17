/**
 * Catálogo Oficial de Tipos de Justificación y Licencias (t_tipo_justificacion)
 * Sincronizado con la base de datos oficial de la U.E. José Ignacio de Sanjinés 1
 */
export class TipoLicencia {
  static TIPOS = {
    LICENCIA_MEDICA: {
      id: 1,
      codigo: 'MED',
      nombre: 'Licencia Médica',
      nombre_tipo: 'Licencia Médica',
      descripcion: 'Atención médica o reposo prescrito por la Caja Nacional de Salud (CNS) o médico tratante.',
      diasSugeridos: null,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Certificado Médico CNS / Formulario AVC-04',
    },
    COMISION_OFICIAL: {
      id: 2,
      codigo: 'COM',
      nombre: 'Comisión Oficial',
      nombre_tipo: 'Comisión Oficial',
      descripcion: 'Convocatorias distritales, departamentales, eventos pedagógicos, científicos o deportivos del Ministerio.',
      diasSugeridos: null,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Memorándum de Comisión / Circular Distrital',
    },
    DUELO_FAMILIAR: {
      id: 3,
      codigo: 'DUE',
      nombre: 'Duelo Familiar',
      nombre_tipo: 'Duelo Familiar',
      descripcion: 'Fallecimiento de cónyuge, padres o hijos (3 días hábiles normativos según normativa laboral).',
      diasSugeridos: 3,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Certificado de Defunción',
    },
    PERMISO_PARTICULAR: {
      id: 4,
      codigo: 'PER',
      nombre: 'Permiso Particular',
      nombre_tipo: 'Permiso Particular',
      descripcion: 'Permiso personal normado por reglamento escolar (hasta 2 días continuos, máximo 6 días al año).',
      diasSugeridos: 2,
      requiereDocumento: false,
      tipoDocumentoRequerido: 'Nota de Solicitud Formal',
    },
    CAPACITACION_INSTITUCIONAL: {
      id: 5,
      codigo: 'CAP',
      nombre: 'Capacitación Institucional',
      nombre_tipo: 'Capacitación Institucional',
      descripcion: 'Talleres oficiales UNEFCO, PROFOCOM o cursos de actualización docente autorizados.',
      diasSugeridos: 1,
      requiereDocumento: true,
      tipoDocumentoRequerido: 'Convocatoria Oficial / Constancia de Asistencia',
    },
  }

  static getLista() {
    return Object.values(TipoLicencia.TIPOS)
  }

  static obtenerPorId(id) {
    const num = Number(id)
    return Object.values(TipoLicencia.TIPOS).find((t) => t.id === num) || TipoLicencia.TIPOS.PERMISO_PARTICULAR
  }
}
