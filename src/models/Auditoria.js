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
  } = {}) {
    this.id_auditoria = Number(id_auditoria)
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

  get badgeSeveridadClass() {
    switch (this.nivel_severidad) {
      case 'Crítico':
        return 'badge-error text-white'
      case 'Advertencia':
        return 'badge-warning text-white'
      case 'Info':
        return 'badge-info text-white'
      default:
        return 'badge-ghost text-base-content/70'
    }
  }

  get badgeModuloClass() {
    switch (this.modulo) {
      case 'Autenticación':
        return 'badge-neutral text-white'
      case 'Biometría':
        return 'badge-primary text-white'
      case 'Licencias':
        return 'badge-secondary text-white'
      case 'Personal':
        return 'badge-accent text-white'
      case 'Usuarios':
        return 'badge-warning text-white'
      case 'Horarios':
        return 'badge-info text-white'
      default:
        return 'badge-ghost text-base-content/80'
    }
  }
}
