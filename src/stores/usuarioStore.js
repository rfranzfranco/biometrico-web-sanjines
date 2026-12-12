// ViewModel de cuentas de usuario: filtros locales, alta/edición, restablecimiento OTP y baja lógica.
import { defineStore } from 'pinia'
import { usuarioService } from '../services/usuarioService.js'
import { rolService } from '../services/rolService.js'

export const useUsuarioStore = defineStore('usuario', {
  state: () => ({
    usuariosList: [],
    roles: [],
    isLoading: false,
    errorMessage: null,
    filtroTexto: '',
    filtroRol: 'Todos',
    filtroEstado: 'Todos',
  }),

  getters: {
    usuariosFiltrados: (state) => {
      let lista = [...state.usuariosList]

      if (state.filtroTexto.trim()) {
        const query = state.filtroTexto.toLowerCase().trim()
        lista = lista.filter((u) => {
          const matchUsername = u.nombre_usuario.toLowerCase().includes(query)
          const matchNombre = u.nombreCompleto.toLowerCase().includes(query)
          const matchRol = u.nombreRol.toLowerCase().includes(query)
          const matchCi = u.personal?.ci?.toLowerCase().includes(query) || false
          return matchUsername || matchNombre || matchRol || matchCi
        })
      }

      if (state.filtroRol !== 'Todos') {
        lista = lista.filter((u) => u.nombreRol.toLowerCase() === state.filtroRol.toLowerCase())
      }

      if (state.filtroEstado !== 'Todos') {
        lista = lista.filter((u) => u.estado.toLowerCase() === state.filtroEstado.toLowerCase())
      }

      return lista
    },

    totalUsuarios: (state) => state.usuariosList.length,
    totalActivos: (state) => state.usuariosList.filter((u) => u.estaActivo()).length,
    totalSuspendidos: (state) => state.usuariosList.filter((u) => u.estaSuspendido()).length,
    totalInactivos: (state) => state.usuariosList.filter((u) => u.estaInactivo()).length,
  },

  actions: {
    async cargarUsuarios() {
      this.isLoading = true
      this.errorMessage = null
      try {
        this.usuariosList = await usuarioService.listar()
      } catch (err) {
        this.errorMessage = err.message || 'Error al obtener la lista de usuarios.'
      } finally {
        this.isLoading = false
      }
    },

    async cargarRoles() {
      try {
        this.roles = await rolService.listar()
      } catch (err) {
        this.errorMessage = err.message || 'Error al cargar el catálogo de roles.'
      }
    },

    async guardarUsuario(datos) {
      this.isLoading = true
      this.errorMessage = null
      try {
        if (datos.id_usuario) {
          const resultado = await usuarioService.actualizar(datos.id_usuario, datos)
          const index = this.usuariosList.findIndex((u) => u.id_usuario === datos.id_usuario)
          if (index !== -1) {
            this.usuariosList[index] = resultado
          }
          return { success: true, usuario: resultado }
        }
        const creado = await usuarioService.crear(datos)
        this.usuariosList.push(creado.usuario)
        return {
          success: true,
          usuario: creado.usuario,
          notificacion_correo: creado.notificacion_correo || null,
          respaldo_credenciales: creado.respaldo_credenciales || null,
        }
      } catch (err) {
        this.errorMessage = err.message || 'Error al guardar la cuenta de usuario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    async resetearClave(id, nuevaClave) {
      this.isLoading = true
      this.errorMessage = null
      try {
        const res = await usuarioService.resetearClave(id, nuevaClave)
        const index = this.usuariosList.findIndex((u) => u.id_usuario === Number(id))
        if (index !== -1) {
          this.usuariosList[index].debe_cambiar_contrasena = true
        }
        return {
          success: true,
          notificacion_correo: res?.notificacion_correo || null,
          respaldo_credenciales: res?.respaldo_credenciales || null,
        }
      } catch (err) {
        this.errorMessage = err.message || 'Error al restablecer la contraseña.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    async cambiarEstado(id, nuevoEstado) {
      this.isLoading = true
      this.errorMessage = null
      try {
        const actualizado = await usuarioService.cambiarEstado(id, nuevoEstado)
        const index = this.usuariosList.findIndex((u) => u.id_usuario === Number(id))
        if (index !== -1) {
          this.usuariosList[index] = actualizado
        }
        return { success: true, usuario: actualizado }
      } catch (err) {
        this.errorMessage = err.message || 'Error al cambiar estado de la cuenta.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    async reactivarUsuario(id) {
      return this.cambiarEstado(id, 'Activo')
    },

    async eliminarUsuario(id, idUsuarioEnSesion) {
      this.isLoading = true
      this.errorMessage = null
      try {
        const res = await usuarioService.eliminar(id, idUsuarioEnSesion)
        const index = this.usuariosList.findIndex((u) => Number(u.id_usuario) === Number(id))
        if (index !== -1) {
          if (res?.usuario) {
            this.usuariosList[index] = res.usuario
          } else {
            this.usuariosList[index].estado = 'Inactivo'
          }
        }
        return { success: true, modo: res?.modo || 'baja_logica', usuario: res?.usuario || null }
      } catch (err) {
        this.errorMessage = err.message || 'Error al dar de baja la cuenta de usuario.'
        return { success: false, error: this.errorMessage }
      } finally {
        this.isLoading = false
      }
    },

    limpiarFiltros() {
      this.filtroTexto = ''
      this.filtroRol = 'Todos'
      this.filtroEstado = 'Todos'
    },

    clearError() {
      this.errorMessage = null
    },
  },
})
