import { Rol } from './Rol.js'
import { Personal } from './Personal.js'

/**
 * Entidad Usuario según el Modelo Conceptual de UWE (Fase 2) y t_usuario.
 */
export class Usuario {
  constructor({
    id_usuario = 0,
    nombre_usuario = '',
    id_personal = null,
    personal = null,
    id_rol = 0,
    rol = null,
    estado = 'Activo',
    nombres = '',
    apellidos = '',
    ci = '',
    celular = '',
    debe_cambiar_contrasena = false,
    fecha_cambio_contrasena = null,
    ultimo_acceso = 'Sin registro previo',
  } = {}) {
    this.id_usuario = Number(id_usuario)
    this.nombre_usuario = String(nombre_usuario)
    this.id_personal = id_personal !== null ? Number(id_personal) : null
    this.personal = personal instanceof Personal ? personal : personal ? new Personal(personal) : null
    this.id_rol = Number(id_rol)
    this.rol =
      rol instanceof Rol ? rol : new Rol(typeof rol === 'string' ? { nombre_rol: rol } : rol || {})
    this.estado = String(estado)
    this.nombres = String(nombres || personal?.nombres || '')
    this.apellidos = String(apellidos || personal?.apellidos || '')
    this.ci = String(ci || personal?.ci || '')
    this.celular = String(celular || personal?.celular || '')
    this.debe_cambiar_contrasena = Boolean(debe_cambiar_contrasena)
    this.fecha_cambio_contrasena = fecha_cambio_contrasena || null
    this.ultimo_acceso = String(ultimo_acceso || 'Sin registro previo')
  }

  get nombreCompleto() {
    if (this.personal) {
      return this.personal.nombreCompleto
    }
    return `${this.nombres} ${this.apellidos}`.trim() || this.nombre_usuario
  }

  get nombre_completo() {
    return this.nombreCompleto
  }

  get id() {
    return this.id_usuario
  }

  get username() {
    return this.nombre_usuario
  }

  get correo() {
    return this.nombre_usuario
  }

  get iniciales() {
    if (this.personal) {
      return this.personal.iniciales
    }
    const n = (this.nombres || '').trim().charAt(0).toUpperCase()
    const a = (this.apellidos || '').trim().charAt(0).toUpperCase()
    return `${n}${a}` || (this.nombre_usuario || 'U').charAt(0).toUpperCase()
  }

  get nombreRol() {
    return this.rol?.nombre_rol || 'Usuario'
  }

  get varianteEstado() {
    if (this.estaActivo()) return 'success'
    if (this.estaSuspendido()) return 'warning'
    if (this.estaInactivo()) return 'danger'
    return 'secondary'
  }

  estaActivo() {
    return this.estado.toLowerCase() === 'activo'
  }

  estaSuspendido() {
    return this.estado.toLowerCase() === 'suspendido'
  }

  estaInactivo() {
    return this.estado.toLowerCase() === 'inactivo'
  }
}
