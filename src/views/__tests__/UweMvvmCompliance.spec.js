import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('/images/icono_joseIgnacioSanjines.ico', () => ({
  default: '/images/icono_joseIgnacioSanjines.ico',
}))

import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import router from '../../router/index.js'
import AppLayout from '../../layouts/AppLayout.vue'
import PersonalView from '../PersonalView.vue'
import UsuariosView from '../UsuariosView.vue'
import AuditoriaView from '../AuditoriaView.vue'
import HorariosView from '../HorariosView.vue'
import { Turno } from '../../models/Turno.js'
import { useAuthStore } from '../../stores/authStore.js'
import { usePersonalStore } from '../../stores/personalStore.js'
import { useAsistenciaStore } from '../../stores/asistenciaStore.js'
import { useHorarioStore } from '../../stores/horarioStore.js'
import { useUsuarioStore } from '../../stores/usuarioStore.js'
import { personalService } from '../../services/personalService.js'
import { usuarioService } from '../../services/usuarioService.js'
import { Asistencia } from '../../models/Asistencia.js'
import { Auditoria } from '../../models/Auditoria.js'
import { Justificacion } from '../../models/Justificacion.js'
import { PlanillaMes } from '../../models/PlanillaMes.js'
import { TipoLicencia } from '../../models/TipoLicencia.js'

describe('Alineación UWE, PRD y Arquitectura MVVM', () => {
  let wrappers = []
  let pinia

  beforeEach(() => {
    localStorage.clear()
    document.body.className = ''
    document.body.style.overflow = ''
    vi.useFakeTimers()
    pinia = createPinia()
    setActivePinia(pinia)
  })

  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
    vi.useRealTimers()
    localStorage.clear()
    document.body.className = ''
    document.body.style.overflow = ''
  })

  it('personalStore y PersonalView completan el enrolamiento en 4 muestras FMD (SDK DigitalPersona)', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const personalStore = usePersonalStore()
    const capturaPromesa = personalStore.iniciarCaptura(3)
    expect(personalStore.pasoCaptura).toBe(1)

    await vi.advanceTimersByTimeAsync(1500)
    const res = await capturaPromesa

    expect(res.success).toBe(true)
    expect(personalStore.pasoCaptura).toBe(4)
    expect(personalStore.capturaCompleta).toBe(true)

    const wrapper = mount(PersonalView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    const huellaBtn = wrapper.find('button[title*="Huella enrolada"]')
    expect(huellaBtn.exists()).toBe(true)
    await huellaBtn.trigger('click')
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(document.body.textContent).toContain('Iniciar Captura (4 Muestras)')
    expect(document.body.textContent).toContain('Huellas registradas (')

    // Confirmación inline antes de eliminar una huella registrada
    const totalAntes = personalStore.totalHuellas
    expect(totalAntes).toBeGreaterThan(0)
    const eliminarHuellaBtn = document.body.querySelector('button[title="Eliminar esta huella"]')
    expect(eliminarHuellaBtn).toBeTruthy()
    eliminarHuellaBtn.click()
    await flushPromises()

    // No debe eliminar directamente; debe mostrar el panel de confirmación inline
    expect(personalStore.totalHuellas).toBe(totalAntes)
    expect(document.body.textContent).toContain('¿Eliminar la huella de')
    expect(document.body.textContent).toContain('Sí, eliminar huella')

    // Cancelar conserva la huella intacta
    const cancelarElimBtn = Array.from(document.body.querySelectorAll('.modal button')).find((b) =>
      b.textContent?.trim() === 'Cancelar',
    )
    expect(cancelarElimBtn).toBeTruthy()
    cancelarElimBtn.click()
    await flushPromises()
    expect(document.body.textContent).not.toContain('Sí, eliminar huella')
    expect(personalStore.totalHuellas).toBe(totalAntes)

    // Volver a pulsar X y confirmar sí elimina la huella
    document.body.querySelector('button[title="Eliminar esta huella"]').click()
    await flushPromises()
    const confirmarElimBtn = Array.from(document.body.querySelectorAll('.modal button')).find((b) =>
      b.textContent?.includes('Sí, eliminar huella'),
    )
    expect(confirmarElimBtn).toBeTruthy()
    confirmarElimBtn.click()
    await vi.runAllTimersAsync()
    await flushPromises()
    expect(personalStore.totalHuellas).toBe(totalAntes - 1)
  }, 15_000)

  it('PersonalView corrige SIE 81230110, carga_horaria null en administrativos, asignatura_grado, catálogos y botón Reactivar en Baja Lógica', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const wrapper = mount(PersonalView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    // 1. Verificar Código SIE 81230110 en encabezado y Ficha Laboral de Directora (carga_horaria null -> No aplica)
    expect(wrapper.text()).toContain('SIE 81230110')
    const verFichaBtn = wrapper.find('button[title="Ver Ficha Laboral Imprimible"]')
    await verFichaBtn.trigger('click')
    await flushPromises()
    const modalFichaTexto = document.body.querySelector('.modal')?.textContent || ''
    expect(modalFichaTexto).toContain('Código SIE: 81230110')
    expect(modalFichaTexto).toContain('Carga Horaria Mensual')
    expect(modalFichaTexto).toContain('No aplica')
    expect(modalFichaTexto).toContain('Directora institucionalizada')

    // Cerrar ficha y abrir modal Registrar Funcionario para comprobar selectores cerrados y asignatura_grado
    const closeBtn = document.body.querySelector('.modal button.btn-close')
    closeBtn.click()
    await flushPromises()

    const nuevoBtn = wrapper.findAll('button').find((b) => b.text().includes('Registrar Funcionario'))
    await nuevoBtn.trigger('click')
    await flushPromises()
    const modalCrear = document.body.querySelector('.modal')
    expect(modalCrear.textContent).toContain('Servicio Educativo / Nivel')
    expect(modalCrear.textContent).toContain('Asignatura / Grado o Función')
    expect(modalCrear.querySelector('datalist')).toBeNull()
    expect(modalCrear.querySelector('optgroup[label="Educación Primaria (MAEP)"]')).toBeTruthy()
    expect(modalCrear.querySelector('optgroup[label="Funciones Administrativas"]')).toBeTruthy()
    expect(modalCrear.textContent).toContain('Educación Básica (ED.BASICA)')
    expect(modalCrear.querySelector('option[value="Licencia"]')).toBeTruthy()
    modalCrear.querySelector('button.btn-close').click()
    await flushPromises()

    // 2. Dar de baja lógica al docente #2 y comprobar que el botón del basurero cambia a Reactivar
    const personalStore = usePersonalStore()
    const bajaPromesa = personalStore.eliminarPersonal(2)
    await vi.runAllTimersAsync()
    const resBaja = await bajaPromesa
    expect(resBaja.success).toBe(true)
    await flushPromises()

    const filaDocente2 = wrapper
      .findAll('tbody tr')
      .find((tr) => tr.text().includes('Carmen Antonieta'))
    expect(filaDocente2).toBeTruthy()
    expect(filaDocente2.text()).toContain('Baja Lógica')
    expect(filaDocente2.find('button[title="Dar de baja funcionario"]').exists()).toBe(false)
    const reactivarBtn = filaDocente2.find('button[title="Reactivar funcionario"]')
    expect(reactivarBtn.exists()).toBe(true)

    // 3. Reactivar desde el botón y verificar retorno a estado Activo
    await reactivarBtn.trigger('click')
    await flushPromises()
    const confirmarReactivarBtn = Array.from(document.body.querySelectorAll('.modal button')).find(
      (b) => b.textContent?.includes('Confirmar Reactivación'),
    )
    expect(confirmarReactivarBtn).toBeTruthy()
    confirmarReactivarBtn.click()
    await vi.runAllTimersAsync()
    await flushPromises()
    expect(filaDocente2.text()).toContain('Activo')
  }, 15_000)

  it('Directora accede a Auditoría en modo lectura sin exportar CSV y entra en Personal/Usuarios solo lectura', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 1, id_personal: 1, id_rol: 1, rol: 'Directora' }
    authStore.token = 'tok-dir-test'

    await router.push('/auditoria')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe('auditoria')

    const layoutWrapper = mount(AppLayout, { global: { plugins: [pinia, router] } })
    wrappers.push(layoutWrapper)
    expect(layoutWrapper.find('a[href="/auditoria"]').exists()).toBe(true)

    const audWrapper = mount(AuditoriaView, { global: { plugins: [pinia] } })
    wrappers.push(audWrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(audWrapper.text()).toContain('Dirección y Administración')
    expect(audWrapper.find('button[title*="Exportar archivo CSV"]').exists()).toBe(false)
    expect(audWrapper.find('button[title*="Imprimir acta"]').exists()).toBe(true)

    const personalWrapper = mount(PersonalView, { global: { plugins: [pinia] } })
    wrappers.push(personalWrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(personalWrapper.text()).toContain('Solo lectura (Dirección)')
    expect(personalWrapper.text()).not.toContain('Registrar Funcionario')
    expect(personalWrapper.find('button[title="Ver Ficha Laboral Imprimible"]').exists()).toBe(true)
    expect(personalWrapper.find('button[title="Editar datos del funcionario"]').exists()).toBe(false)
    expect(personalWrapper.find('button[title="Dar de baja funcionario"]').exists()).toBe(false)

    const usuariosWrapper = mount(UsuariosView, { global: { plugins: [pinia] } })
    wrappers.push(usuariosWrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(usuariosWrapper.text()).toContain('Solo lectura (Dirección)')
    expect(usuariosWrapper.text()).not.toContain('Nueva Cuenta')
    expect(usuariosWrapper.find('button[title="Restablecer contraseña"]').exists()).toBe(false)
    expect(usuariosWrapper.find('button[title="Editar cuenta"]').exists()).toBe(false)
    expect(usuariosWrapper.find('button[title="Dar de baja cuenta"]').exists()).toBe(false)
  })

  it('authStore.actualizarPerfilSeguridad persiste el celular y asisStore reinicia el escáner en 3000 ms', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador', celular: '70000000' }
    authStore.token = 'tok-admin'

    const ok = authStore.actualizarPerfilSeguridad({ celular: '71234567' })
    expect(ok).toBe(true)
    expect(authStore.currentUser.celular).toBe('71234567')
    const persisted = JSON.parse(localStorage.getItem('biocheck_auth_session'))
    expect(persisted.usuario.celular).toBe('71234567')

    const asistenciaStore = useAsistenciaStore()
    let resuelto = false
    const promesa = asistenciaStore
      .procesarMarcacion({
        idPersonal: 1,
        fechaISO: '2026-11-17',
        horaStr: '07:50:00',
      })
      .then((r) => {
        resuelto = true
        return r
      })
    while (!resuelto) {
      await vi.advanceTimersByTimeAsync(50)
    }
    const res = await promesa
    expect(res.success).toBe(true)
    expect(res.asistencia.estado_asistencia).toBe('Puntual')
    expect(res.asistencia.minutos_atraso).toBe(0)
    expect(asistenciaStore.estadoEscaner).toBe('exito')

    await vi.advanceTimersByTimeAsync(2500)
    expect(asistenciaStore.estadoEscaner).toBe('exito')

    await vi.advanceTimersByTimeAsync(550)
    expect(asistenciaStore.estadoEscaner).toBe('espera')

    // Regla normativa de tolerancia: 08:04 (<= 5 min) es Puntual con 0 min; 08:15 (> 5 min) cuenta 10 min de atraso
    let rTolDone = false
    const pTol = asistenciaStore
      .procesarMarcacion({
        idPersonal: 2,
        fechaISO: '2026-11-17',
        horaStr: '08:04:00',
      })
      .then((r) => {
        rTolDone = true
        return r
      })
    while (!rTolDone) {
      await vi.advanceTimersByTimeAsync(50)
    }
    const resTol = await pTol
    expect(resTol.success).toBe(true)
    expect(resTol.asistencia.estado_asistencia).toBe('Puntual')
    expect(resTol.asistencia.minutos_atraso).toBe(0)

    let rAtrDone = false
    const pAtr = asistenciaStore
      .procesarMarcacion({
        idPersonal: 1,
        fechaISO: '2026-11-18',
        horaStr: '08:15:00',
      })
      .then((r) => {
        rAtrDone = true
        return r
      })
    while (!rAtrDone) {
      await vi.advanceTimersByTimeAsync(50)
    }
    const resAtr = await pAtr
    expect(resAtr.success).toBe(true)
    expect(resAtr.asistencia.estado_asistencia).toBe('Atraso')
    expect(resAtr.asistencia.minutos_atraso).toBe(10)
  })

  it('Los modelos de dominio exponen variantes semánticas MVVM y atributos UWE/PRD', () => {
    const asist = new Asistencia({ estado_asistencia: 'Puntual', tipo_marca: 'Entrada' })
    expect(asist.varianteEstado).toBe('success')

    const planilla = new PlanillaMes({ estado_cierre: 'Observado' })
    expect(planilla.varianteEstado).toBe('warning')

    const audit = new Auditoria({ accion: 'Login OK', ip_origen: '127.0.0.1', nivel_severidad: 'Info' })
    expect(audit.accion).toBe('Login OK')
    expect(audit.ip_origen).toBe('127.0.0.1')
    expect(audit.varianteSeveridad).toBe('info')

    const just = new Justificacion({ id_tipo_licencia: 2, estado: 'Pendiente' })
    expect(just.id_tipo_licencia).toBe(2)
    expect(just.estado).toBe('Pendiente')
    expect(just.varianteEstado).toBe('warning')

    const tipo = TipoLicencia.obtenerPorId(1)
    expect(tipo.id).toBe(1)
    expect(tipo.nombre_tipo).toBe('Licencia Médica')
    expect(tipo.requiereDocumento).toBe(true)
  })

  it('horarioStore carga los 35 funcionarios desde personalService (5 asignados y 30 pendientes) e incluye altas nuevas', async () => {
    const horarioStore = useHorarioStore()
    const cargaInicial = horarioStore.inicializar()
    await vi.runAllTimersAsync()
    await cargaInicial

    expect(horarioStore.totalPersonal).toBe(35)
    expect(horarioStore.totalAsignados).toBe(5)
    expect(horarioStore.totalPendientes).toBe(30)

    const creacion = personalService.crear({
      nombres: 'Lucía',
      apellido_paterno: 'Quispe',
      apellido_materno: 'Mamani',
      ci: '9988776',
      rda: '887766',
      id_cargo: 2,
    })
    await vi.runAllTimersAsync()
    const nuevoFuncionario = await creacion

    const recarga = horarioStore.inicializar()
    await vi.runAllTimersAsync()
    await recarga

    expect(horarioStore.totalPersonal).toBe(36)
    expect(horarioStore.totalPendientes).toBe(31)
    const encontrado = horarioStore.personalList.find(
      (p) => p.id_personal === nuevoFuncionario.id_personal,
    )
    expect(encontrado).toBeDefined()
    expect(encontrado.tieneHorario).toBe(false)
    expect(encontrado.estadoHorarioTexto).toBe('Pendiente')
  })

  it('HorariosView infiere horarios de Turno Tarde, muestra No aplica en Administrativos, permite configurar tolerancia solo al Admin y modo soloPropio para Docente', async () => {
    const turnoTardeApi = new Turno({ id_turno: 2, nombre_turno: 'Tarde', tolerancia_minutos: 5 })
    expect(turnoTardeApi.hora_inicio_defecto).toBe('13:30')
    expect(turnoTardeApi.hora_fin_defecto).toBe('18:00')

    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const hAdmin = mount(HorariosView, { global: { plugins: [pinia] } })
    wrappers.push(hAdmin)
    await vi.runAllTimersAsync()
    await flushPromises()

    // Directora (id_personal = 1, Administrativo) muestra "No aplica (Administrativo)" y nunca "88 hrs/mes"
    expect(hAdmin.text()).toContain('No aplica (Administrativo)')
    expect(hAdmin.text()).toContain('Tolerancia (5 min)')
    // Turno Tarde oculto en la interfaz (U.E. Sanjinés 1 solo opera en Turno Mañana)
    expect(hAdmin.text()).not.toContain('Tarde (13:30 - 18:00)')

    // Abrir modal de tolerancia y verificar que solo muestra Turno Mañana
    const btnTol = hAdmin.findAll('button').find((b) => b.text().includes('Tolerancia ('))
    await btnTol.trigger('click')
    await flushPromises()
    const modalTolTexto = document.body.querySelector('.modal')?.textContent || ''
    expect(modalTolTexto).toContain('Turno Mañana')
    expect(modalTolTexto).not.toContain('Turno Tarde')
    document.body.querySelector('.modal button.btn-close').click()
    await flushPromises()

    // Actualizar tolerancia desde el store refleja el nuevo valor en pantalla
    const horarioStore = useHorarioStore()
    const actTol = horarioStore.actualizarTurno(1, { tolerancia_minutos: 10 })
    await vi.runAllTimersAsync()
    const resTol = await actTol
    expect(resTol.success).toBe(true)
    await flushPromises()
    expect(hAdmin.text()).toContain('Tolerancia (10 min)')
    expect(hAdmin.text()).toContain('tolerancia oficial 10 min')

    // Como Docente: solo ve su propio horario, sin directorio lateral ni botón de Tolerancia
    authStore.user = { id_usuario: 4, id_personal: 2, id_rol: 4, rol: 'Docente' }
    const hDoc = mount(HorariosView, { global: { plugins: [pinia] } })
    wrappers.push(hDoc)
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(hDoc.text()).toContain('Consulta de Horarios y Turnos')
    expect(hDoc.find('aside.sidebar-directorio').exists()).toBe(false)
    expect(hDoc.text()).not.toContain('Tolerancia (')
    expect(hDoc.text()).not.toContain('Guardar Horario')
    expect(horarioStore.personalList).toHaveLength(1)
    expect(horarioStore.funcionarioSeleccionado?.id_personal).toBe(2)
  }, 15_000)

  it('Baja estrictamente lógica en usuarios y personal, botón Reactivar en cuentas inactivas y nombre completo al editar', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }
    const usuarioStore = useUsuarioStore()

    // 1. Dar de baja lógica a un usuario directamente desde Gestión de Usuarios
    const cargaU = usuarioStore.cargarUsuarios()
    await vi.runAllTimersAsync()
    await cargaU

    expect(usuarioStore.usuariosList.some((u) => u.id_usuario === 4)).toBe(true)
    const bajaDirecta = usuarioStore.eliminarUsuario(4, authStore.user.id_usuario)
    await vi.runAllTimersAsync()
    const resBajaDirecta = await bajaDirecta
    expect(resBajaDirecta.success).toBe(true)
    expect(resBajaDirecta.modo).toBe('baja_logica')

    // La cuenta permanece en lista con estado 'Inactivo' (sin DELETE físico)
    const usr4 = usuarioStore.usuariosList.find((u) => u.id_usuario === 4)
    expect(usr4).toBeTruthy()
    expect(usr4.estaInactivo()).toBe(true)

    // No permitir volver a dar de baja una cuenta ya inactiva ni auto-baja de sesión activa
    const dobleBaja = usuarioStore.eliminarUsuario(4, authStore.user.id_usuario)
    await vi.runAllTimersAsync()
    expect((await dobleBaja).success).toBe(false)

    const autoBaja = usuarioStore.eliminarUsuario(3, authStore.user.id_usuario)
    await vi.runAllTimersAsync()
    expect((await autoBaja).success).toBe(false)

    // 2. Crear docente + cuenta 1:1 y verificar UI de UsuariosView (Reactivar en inactivo y Editar)
    const creacionPers = personalService.crear({
      nombres: 'Remberto',
      apellido_paterno: 'Franco',
      apellido_materno: 'Vega',
      ci: '8877665',
      rda: '776655',
      id_cargo: 2,
    })
    await vi.runAllTimersAsync()
    const remberto = await creacionPers

    const creacionUsr = usuarioStore.guardarUsuario({
      id_personal: remberto.id_personal,
      nombre_usuario: 'remberto.franco@sanjines1.edu.bo',
      id_rol: 4,
      clave: 'secret123',
      estado: 'Activo',
    })
    await vi.runAllTimersAsync()
    const usrRemberto = await creacionUsr
    expect(usrRemberto.success).toBe(true)
    expect(usrRemberto.usuario.personal.nombreCompleto).toContain('Remberto Franco')

    const uView = mount(UsuariosView, { global: { plugins: [pinia] } })
    wrappers.push(uView)
    await vi.runAllTimersAsync()
    await flushPromises()

    // Comprobar que la columna Estado usa badges estáticos (sin botón clicable) igual que Docentes y Personal
    const celdasEstado = uView.findAll('tbody tr').map((tr) => tr.findAll('td')[3])
    expect(celdasEstado.length).toBeGreaterThan(0)
    for (const tdEstado of celdasEstado) {
      expect(tdEstado.find('button').exists()).toBe(false)
      expect(tdEstado.find('span.badge.rounded-pill').exists()).toBe(true)
    }

    // Comprobar que Nueva Cuenta genera contraseña temporal = primer nombre + CI
    const btnNuevaCuenta = uView.findAll('button').find((b) => b.text().includes('Nueva Cuenta'))
    expect(btnNuevaCuenta).toBeTruthy()
    await btnNuevaCuenta.trigger('click')
    await flushPromises()
    const modalCrear = document.body.querySelector('.modal')
    expect(modalCrear).toBeTruthy()
    const selectFunc = modalCrear.querySelector('select')
    const inputClave = modalCrear.querySelector('input[type="password"]')
    const personalStore = usePersonalStore()
    const funcInicial = personalStore.personalList.find(
      (p) => String(p.id_personal) === String(selectFunc.value),
    )
    expect(funcInicial).toBeTruthy()
    const primerNombreEsperado = funcInicial.nombres
      .trim()
      .split(/\s+/)[0]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
    const ciEsperado = String(funcInicial.ci).toLowerCase().replace(/[^a-z0-9]/g, '')
    expect(inputClave.value).toBe(`${primerNombreEsperado}${ciEsperado}`)
    expect(inputClave.value).not.toBe('admin123')
    modalCrear.querySelector('button.btn-close').click()
    await flushPromises()

    // Comprobar que la fila inactiva (#4, docente@sanjines1.edu.bo) muestra botón Reactivar en lugar de Dar de baja
    const filaInactiva = uView
      .findAll('tbody tr')
      .find((tr) => tr.text().includes('docente@sanjines1.edu.bo'))
    expect(filaInactiva).toBeTruthy()
    expect(filaInactiva.text()).toContain('Inactivo')
    expect(filaInactiva.find('button[title="Dar de baja cuenta"]').exists()).toBe(false)
    const reactivarCuentaBtn = filaInactiva.find('button[title="Reactivar cuenta"]')
    expect(reactivarCuentaBtn.exists()).toBe(true)

    // Reactivar cuenta desde la UI
    await reactivarCuentaBtn.trigger('click')
    await flushPromises()
    const confirmarReactivarUsr = Array.from(document.body.querySelectorAll('.modal button')).find(
      (b) => b.textContent?.includes('Confirmar Reactivación'),
    )
    expect(confirmarReactivarUsr).toBeTruthy()
    confirmarReactivarUsr.click()
    await vi.runAllTimersAsync()
    await flushPromises()
    expect(filaInactiva.text()).toContain('Activo')

    // Verificar en UsuariosView que Editar muestra el nombre completo del funcionario
    const filaRemberto = uView
      .findAll('tbody tr')
      .find((tr) => tr.text().includes('remberto.franco@sanjines1.edu.bo'))
    expect(filaRemberto).toBeTruthy()
    await filaRemberto.find('button[title="Editar cuenta"]').trigger('click')
    await flushPromises()
    const textoModalEditar = document.body.querySelector('.modal')?.textContent || ''
    expect(textoModalEditar).toContain('Remberto Franco Vega')

    // Ejecutar baja lógica del funcionario y comprobar inactivación automática en usuarios (sin DELETE físico)
    const bajaPers = personalService.eliminar(remberto.id_personal)
    await vi.runAllTimersAsync()
    const resBajaPers = await bajaPers
    expect(resBajaPers.modo).toBe('baja_logica')
    expect(resBajaPers.personal.estado_laboral).toBe('Baja Lógica')

    const listaFinal = usuarioService.listar()
    await vi.runAllTimersAsync()
    const usuariosRestantes = await listaFinal
    const cuentaRemberto = usuariosRestantes.find(
      (u) => u.nombre_usuario === 'remberto.franco@sanjines1.edu.bo',
    )
    expect(cuentaRemberto).toBeTruthy()
    expect(cuentaRemberto.estado).toBe('Inactivo')
  }, 15_000)
})
