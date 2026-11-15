/**
 * Entidad Auditoria
 * Representa un registro de seguridad y trazabilidad transaccional en la bitácora institucional t_auditoria.
 */
export class Auditoria {
  constructor({
    id_auditoria = 0,
    fecha_hora = '',
    usuario = 'admin',
    nombre_responsable = 'Administrador del Sistema',
    rol = 'Administrador',
    modulo = 'Autenticación',
    accion = 'Inicio de Sesión',
    descripcion = '',
    ip_origen = '192.168.1.15 (Terminal Secretaría)',
    nivel_severidad = 'Info',
    id_usuario = null,
  } = {}) {
    this.id_auditoria = Number(id_auditoria)
    this.id_usuario = id_usuario !== null ? Number(id_usuario) : null
    this.fecha_hora = String(fecha_hora || new Date().toISOString().replace('T', ' ').substring(0, 19))
    this.usuario = String(usuario)
    this.nombre_responsable = String(nombre_responsable)
    this.rol = String(rol)
    this.modulo = String(modulo)
    this.accion = String(accion)
    this.descripcion = String(descripcion).trim()
    this.ip_origen = String(ip_origen)
    this.nivel_severidad = String(nivel_severidad || 'Info')
  }

  get esCritico() {
    return this.nivel_severidad === 'Crítico'
  }

  get esAdvertencia() {
    return this.nivel_severidad === 'Advertencia'
  }

  get esInformativo() {
    return this.nivel_severidad === 'Info' || this.nivel_severidad === 'Informativo'
  }

  get evento() {
    return this.accion
  }

  get detalle_ip() {
    return this.ip_origen
  }

  get varianteSeveridad() {
    switch (this.nivel_severidad) {
      case 'Crítico':
        return 'danger'
      case 'Advertencia':
        return 'warning'
      case 'Info':
      case 'Informativo':
        return 'info'
      default:
        return 'neutral'
    }
  }

  get varianteModulo() {
    switch (this.modulo) {
      case 'Autenticación':
        return 'neutral'
      case 'Biometría':
        return 'primary'
      case 'Licencias':
        return 'secondary'
      case 'Personal':
        return 'accent'
      case 'Usuarios':
        return 'warning'
      case 'Horarios':
        return 'info'
      default:
        return 'neutral'
    }
  }
}
