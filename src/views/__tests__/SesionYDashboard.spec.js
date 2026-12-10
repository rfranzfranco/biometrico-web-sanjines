import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('/images/icono_joseIgnacioSanjines.ico', () => ({
  default: '/images/icono_joseIgnacioSanjines.ico',
}))

import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import router from '../../router/index.js'
import LoginView from '../LoginView.vue'
import InicioView from '../InicioView.vue'
import UsuariosView from '../UsuariosView.vue'
import CambiarPasswordView from '../CambiarPasswordView.vue'
import { useAuthStore } from '../../stores/authStore.js'
import { useInicioStore } from '../../stores/inicioStore.js'
import { estaTokenJwtExpirado, obtenerExpiracionMs } from '../../utils/jwtUtils.js'
import { apiClient, setUnauthorizedHandler, resetUnauthorizedGuard } from '../../utils/apiClient.js'

function crearJwtPrueba(payloadObj) {
  const b64 = (obj) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payloadObj)}.firma_demo`
}

describe('Etapa 7: Expiración global de sesión JWT y Tablero Operativo de Inicio', () => {
  let wrappers = []
  let pinia

  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-18T08:15:00-04:00'))
    pinia = createPinia()
    setActivePinia(pinia)
    setUnauthorizedHandler(null)
    resetUnauthorizedGuard()
  })

  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
    setUnauthorizedHandler(null)
    vi.restoreAllMocks()
    vi.useRealTimers()
    localStorage.clear()
  })

  it('jwtUtils detecta expiración en tokens JWT reales y respeta tokens sintéticos de pruebas', () => {
    const ahoraSeg = Math.floor(Date.now() / 1000)
    const tokenVigente = crearJwtPrueba({ id_usuario: 3, exp: ahoraSeg + 1800 })
    const tokenExpirado = crearJwtPrueba({ id_usuario: 3, exp: ahoraSeg - 60 })

    expect(obtenerExpiracionMs(tokenVigente)).toBe((ahoraSeg + 1800) * 1000)
    expect(estaTokenJwtExpirado(tokenVigente)).toBe(false)
    expect(estaTokenJwtExpirado(tokenExpirado)).toBe(true)
    expect(estaTokenJwtExpirado('tok-admin-sintetico')).toBe(false)
  })

  it('apiClient dispara el handler de sesión expirada una sola vez ante múltiples 401 concurrentes y en 403 ACCOUNT_INACTIVE', async () => {
    localStorage.setItem('biocheck_auth_session', JSON.stringify({ token: 'tok', usuario: { id_usuario: 3 } }))
    const handler = vi.fn()
    setUnauthorizedHandler(handler)

    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify({ error: 'Su sesión ha expirado.', code: 'INVALID_TOKEN' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    )

    const resultados = await Promise.allSettled([
      apiClient.get('/personal'),
      apiClient.get('/justificaciones'),
      apiClient.get('/asistencias'),
    ])

    expect(resultados.every((r) => r.status === 'rejected' && r.reason?.isAuthExpired === true)).toBe(true)
    expect(localStorage.getItem('biocheck_auth_session')).toBeNull()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ status: 401, reason: 'expired' }))

    // Probar también cuenta suspendida (403 ACCOUNT_INACTIVE) tras reiniciar guard
    resetUnauthorizedGuard()
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Cuenta suspendida.', code: 'ACCOUNT_INACTIVE' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      }),
    )

    await expect(apiClient.get('/personal')).rejects.toMatchObject({
      status: 403,
      isAuthExpired: true,
    })
    expect(handler).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 403, reason: 'inactive' }),
    )
  })

  it('router.beforeEach redirige a /login?expired=1 cuando el JWT expiró y LoginView muestra el aviso contextual', async () => {
    const ahoraSeg = Math.floor(Date.now() / 1000)
    const tokenExpirado = crearJwtPrueba({ id_usuario: 3, exp: ahoraSeg - 120 })

    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }
    authStore.token = tokenExpirado
    localStorage.setItem(
      'biocheck_auth_session',
      JSON.stringify({ token: tokenExpirado, usuario: authStore.user }),
    )

    await router.push('/personal')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.expired).toBe('1')
    expect(router.currentRoute.value.query.redirect).toBe('/personal')
    expect(authStore.isAuthenticated).toBe(false)
    expect(localStorage.getItem('biocheck_auth_session')).toBeNull()

    // Verificar aviso en LoginView para expired=1 y expired=inactive
    const wrapper = mount(LoginView, { global: { plugins: [pinia, router] } })
    wrappers.push(wrapper)
    await flushPromises()

    expect(wrapper.text()).toContain('Tu sesión expiró por tiempo límite de seguridad')

    await router.push({ name: 'login', query: { expired: 'inactive' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Tu cuenta institucional fue inactivada o suspendida')
  })

  it('InicioView muestra el tablero operativo institucional (KPIs, 2 gráficos, pestañas, RBAC) sin duplicar el menú lateral', async () => {
    const testRouter = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'inicio', component: InicioView },
        { path: '/kiosco', name: 'kiosco', component: { template: '<div />' } },
        { path: '/dashboard', name: 'dashboard', component: { template: '<div />' } },
        { path: '/justificaciones', name: 'justificaciones', component: { template: '<div />' } },
        { path: '/asistencia', name: 'asistencia', component: { template: '<div />' } },
        { path: '/personal', name: 'personal', component: { template: '<div />' } },
        { path: '/horarios', name: 'horarios', component: { template: '<div />' } },
      ],
    })
    await testRouter.push('/')
    await testRouter.isReady()

    const authStore = useAuthStore()
    authStore.user = {
      id_usuario: 1,
      id_personal: 1,
      id_rol: 1,
      rol: 'Directora',
      nombreCompleto: 'Betty Cortez Choque',
    }

    const wrapper = mount(InicioView, { global: { plugins: [pinia, testRouter] } })
    wrappers.push(wrapper)

    const inicioStore = useInicioStore()
    for (let i = 0; i < 20 && (!inicioStore.resumen || inicioStore.cargando); i++) {
      await vi.advanceTimersByTimeAsync(100)
      await flushPromises()
    }

    const texto = wrapper.text()
    expect(texto).toContain('Panel Operativo Diario')
    expect(texto).not.toContain('Módulos del Sistema Institucional')
    expect(texto).toContain('Asistencias Marcadas Hoy')
    expect(texto).toContain('Faltan por Marcar')
    expect(texto).toContain('En Licencia Hoy')
    expect(texto).toContain('Justificaciones Pendientes')
    expect(texto).toContain('Estado de la jornada de hoy')
    expect(texto).toContain('Asistencia de los últimos 5 días hábiles')
    expect(wrapper.findAll('canvas')).toHaveLength(2)
    // Directora ve botón Dictaminar
    expect(texto).toContain('Dictaminar')

    // Cambiar entre pestañas operativas
    const tabLicencias = wrapper.findAll('button[role="tab"]').find((b) => b.text().includes('En licencia hoy'))
    expect(tabLicencias).toBeTruthy()
    await tabLicencias.trigger('click')
    await flushPromises()
    expect(tabLicencias.classes()).toContain('btn-primary')

    const tabMarcas = wrapper.findAll('button[role="tab"]').find((b) => b.text().includes('Últimas marcaciones'))
    expect(tabMarcas).toBeTruthy()
    await tabMarcas.trigger('click')
    await flushPromises()
    expect(tabMarcas.classes()).toContain('btn-primary')

    // Como Administrador no ve "Dictaminar" sino "Revisar"
    authStore.user = {
      id_usuario: 3,
      id_personal: 25,
      id_rol: 3,
      rol: 'Administrador',
      nombreCompleto: 'Iran Anacely Flores Melendres',
    }
    await flushPromises()
    expect(wrapper.text()).toContain('Revisar')
    expect(wrapper.text()).not.toContain('Dictaminar')
  })

  it('InicioView muestra el resumen personal exclusivo para Docente sin exponer datos de terceros', async () => {
    const testRouter = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'inicio', component: InicioView },
        { path: '/justificaciones', name: 'justificaciones', component: { template: '<div />' } },
        { path: '/asistencia', name: 'asistencia', component: { template: '<div />' } },
        { path: '/horarios', name: 'horarios', component: { template: '<div />' } },
      ],
    })
    await testRouter.push('/')
    await testRouter.isReady()

    const authStore = useAuthStore()
    authStore.user = {
      id_usuario: 4,
      id_personal: 2,
      id_rol: 4,
      rol: 'Docente',
      nombreCompleto: 'Carmen Antonieta Mamani Limachi',
    }

    const wrapper = mount(InicioView, { global: { plugins: [pinia, testRouter] } })
    wrappers.push(wrapper)

    const inicioStore = useInicioStore()
    for (let i = 0; i < 20 && (!inicioStore.resumen || inicioStore.cargando); i++) {
      await vi.advanceTimersByTimeAsync(100)
      await flushPromises()
    }

    const texto = wrapper.text()
    expect(texto).toContain('Mi Resumen de Asistencia')
    expect(texto).toContain('Mi Jornada Hoy')
    expect(texto).toContain('Mis Justificaciones')
    expect(texto).toContain('Solicitar Licencia')
    expect(texto).not.toContain('Terminal de Marcación')
    expect(texto).not.toContain('Faltan por Marcar')
    expect(texto).not.toContain('Estado del plantel vigente')
  })

  it('Etapa 9.3: LoginView precarga ?email= desde enlace directo y usa cuentas semilla *@sanjines1.edu.bo', async () => {
    await router.push('/login?email=Maria.Lopez@sanjines1.edu.bo')
    await router.isReady()

    const wrapper = mount(LoginView, { global: { plugins: [pinia, router] } })
    wrappers.push(wrapper)
    await flushPromises()

    const emailInput = wrapper.find('input#inputUser')
    expect(emailInput.attributes('type')).toBe('email')
    expect(emailInput.element.value).toBe('maria.lopez@sanjines1.edu.bo')

    const btnAdmin = wrapper.findAll('button').find((b) => b.text().includes('Admin'))
    expect(btnAdmin).toBeTruthy()
    await btnAdmin.trigger('click')
    expect(emailInput.element.value).toBe('admin@sanjines1.edu.bo')
  })

  it('Etapa 9.3: UsuariosView exige correo válido y muestra tarjeta copiable de respaldo sin bloqueo SMTP', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const wrapper = mount(UsuariosView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    const btnNueva = wrapper.findAll('button').find((b) => b.text().includes('Nueva Cuenta'))
    await btnNueva.trigger('click')
    await flushPromises()

    const modal = document.body.querySelector('.modal')
    const inputEmail = modal.querySelector('input[type="email"]')
    expect(inputEmail).toBeTruthy()
    expect(inputEmail.value).toContain('@sanjines1.edu.bo')

    // Rechazar correo inválido en validación cliente
    inputEmail.value = 'correo_invalido'
    inputEmail.dispatchEvent(new Event('input'))
    await flushPromises()
    const btnCrear = Array.from(modal.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Crear Cuenta'),
    )
    btnCrear.click()
    await flushPromises()
    expect(modal.textContent).toContain('correo electrónico válido')

    // Crear con correo válido -> muestra tarjeta única de respaldo con botón copiar
    const correoNuevo = 'nueva.cuenta@sanjines1.edu.bo'
    inputEmail.value = correoNuevo
    inputEmail.dispatchEvent(new Event('input'))
    await flushPromises()
    btnCrear.click()
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(wrapper.text()).toContain('Credenciales de acceso temporal')
    expect(wrapper.text()).toContain(correoNuevo)
    expect(wrapper.text()).toContain(`/login?email=${correoNuevo}`)
    expect(wrapper.text()).not.toContain('no está configurado')

    const btnCopiar = wrapper.findAll('button').find((b) => b.text().includes('Copiar credenciales'))
    expect(btnCopiar).toBeTruthy()
    await btnCopiar.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(writeText.mock.calls[0][0]).toContain(correoNuevo)
  })

  it('Etapa 9.4: router obliga a /cambiar-password con debe_cambiar_contrasena y CambiarPasswordView completa el cambio', async () => {
    const authStore = useAuthStore()
    const usuarioOtp = {
      id_usuario: 9,
      id_personal: 10,
      id_rol: 4,
      rol: 'Docente',
      nombre_usuario: 'nuevo.docente@sanjines1.edu.bo',
      debe_cambiar_contrasena: true,
    }
    authStore.user = usuarioOtp
    authStore.token = 'tok-otp-test'
    localStorage.setItem(
      'biocheck_auth_session',
      JSON.stringify({ token: authStore.token, usuario: usuarioOtp }),
    )

    // Guardia global bloquea acceso a Inicio mientras debe_cambiar_contrasena sea true
    await router.push('/')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe('cambiar-password')

    const wrapper = mount(CambiarPasswordView, { global: { plugins: [pinia, router] } })
    wrappers.push(wrapper)
    await flushPromises()

    // Contraseña débil rechazada
    await wrapper.find('#otp-actual').setValue('Temp123456')
    await wrapper.find('#otp-nueva').setValue('debil123')
    await wrapper.find('#otp-confirmar').setValue('debil123')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('al menos 8 caracteres, una mayúscula')

    // Cambio válido limpia debe_cambiar_contrasena y redirige a Inicio
    await wrapper.find('#otp-nueva').setValue('Sanjines2026')
    await wrapper.find('#otp-confirmar').setValue('Sanjines2026')
    await wrapper.find('form').trigger('submit')
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(authStore.debeCambiarContrasena).toBe(false)
    expect(router.currentRoute.value.name).toBe('inicio')

    // Una vez cambiada, intentar volver a /cambiar-password redirige a Inicio
    await router.push('/cambiar-password')
    expect(router.currentRoute.value.name).toBe('inicio')
  })
})
