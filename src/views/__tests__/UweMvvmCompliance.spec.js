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
import { useAuthStore } from '../../stores/authStore.js'
import { usePersonalStore } from '../../stores/personalStore.js'
import { useAsistenciaStore } from '../../stores/asistenciaStore.js'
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

  it('personalStore y PersonalView completan el enrolamiento en 3 muestras FMD', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const personalStore = usePersonalStore()
    const capturaPromesa = personalStore.iniciarCaptura(2)
    expect(personalStore.pasoCaptura).toBe(1)

    await vi.advanceTimersByTimeAsync(1500)
    const res = await capturaPromesa

    expect(res.success).toBe(true)
    expect(personalStore.pasoCaptura).toBe(3)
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

    expect(document.body.textContent).toContain('Iniciar Captura (3 Muestras)')
  })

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
    expect(asistenciaStore.estadoEscaner).toBe('exito')

    await vi.advanceTimersByTimeAsync(2500)
    expect(asistenciaStore.estadoEscaner).toBe('exito')

    await vi.advanceTimersByTimeAsync(550)
    expect(asistenciaStore.estadoEscaner).toBe('espera')
  })

  it('Los modelos de dominio exponen variantes semánticas MVVM y alias de compatibilidad UWE/PRD', () => {
    const asist = new Asistencia({ estado_asistencia: 'Puntual', tipo_marca: 'Entrada' })
    expect(asist.varianteEstado).toBe('success')

    const planilla = new PlanillaMes({ estado_cierre: 'Observado' })
    expect(planilla.varianteEstado).toBe('warning')

    const audit = new Auditoria({ accion: 'Login OK', ip_origen: '127.0.0.1', nivel_severidad: 'Info' })
    expect(audit.evento).toBe('Login OK')
    expect(audit.detalle_ip).toBe('127.0.0.1')
    expect(audit.varianteSeveridad).toBe('info')

    const just = new Justificacion({ id_tipo_licencia: 2, estado: 'Pendiente' })
    expect(just.id_tipo_justificacion).toBe(2)
    expect(just.estado_aprobacion).toBe('Pendiente')
    expect(just.varianteEstado).toBe('warning')

    const tipo = TipoLicencia.obtenerPorId(1)
    expect(tipo.id_tipo_justificacion).toBe(1)
    expect(tipo.nombre_tipo).toBe('Licencia Médica')
    expect(tipo.requiere_adjunto).toBe(true)
    expect(tipo.varianteVisual).toBe('danger')
  })
})
