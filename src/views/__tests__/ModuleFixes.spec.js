import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('/images/icono_joseIgnacioSanjines.ico', () => ({
  default: '/images/icono_joseIgnacioSanjines.ico',
}))

import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import AppLayout from '../../layouts/AppLayout.vue'
import TerminalMarcacionView from '../TerminalMarcacionView.vue'
import JustificacionesView from '../JustificacionesView.vue'
import PersonalView from '../PersonalView.vue'
import AuditoriaView from '../AuditoriaView.vue'
import { Auditoria } from '../../models/Auditoria.js'
import { asistenciaService } from '../../services/asistenciaService.js'
import { useAuthStore } from '../../stores/authStore.js'
import { mockPersonal } from '../../data/mockData.js'

function crearRouterPrueba() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'inicio', component: { template: '<div>Inicio</div>' } },
      { path: '/usuarios', name: 'usuarios', component: { template: '<div>Usuarios</div>' } },
      { path: '/auditoria', name: 'auditoria', component: { template: '<div>Auditoría</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div />' } },
    ],
  })
}

describe('Correcciones UI y sincronización mockData (Puntos 1 al 8)', () => {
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

  it('AppLayout usa MenuIcon en móvil y desktop, coloca v1.0 junto al sensor y reemplaza ShieldCheckIcon en Gestión de Usuarios', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id_usuario: 3,
      id_personal: 25,
      id_rol: 3,
      rol: 'Administrador',
      nombres: 'Iran Anacely',
      apellido_paterno: 'Flores',
      nombreCompleto: 'Iran Anacely Flores Melendres',
    }

    const router = crearRouterPrueba()
    await router.push('/')
    await router.isReady()

    const wrapper = mount(AppLayout, {
      global: { plugins: [pinia, router] },
    })
    wrappers.push(wrapper)

    // Punto 1: v1.0 dentro del bloque de sensor, sin repetir Gestión 2026 • Oruro en footer
    const statusBox = wrapper.find('.sidebar-status-box')
    const footerBox = wrapper.find('.sidebar-footer-box')
    expect(statusBox.exists()).toBe(true)
    expect(statusBox.text()).toContain('v1.0')
    expect(footerBox.text()).not.toContain('Gestión 2026 • Oruro')
    expect(footerBox.text()).not.toContain('v1.0')
    expect(footerBox.text()).toContain('Cerrar Sesión')

    // Punto 2: botones de alternancia móvil y desktop usan el mismo componente MenuIcon
    const toggleButtons = wrapper.findAll('.btn-topbar-toggle')
    expect(toggleButtons.length).toBeGreaterThanOrEqual(2)
    expect(wrapper.findAllComponents({ name: 'MenuIcon' })).toHaveLength(2)

    // Punto 7: ítems de dropdown sin !important text-body que bloquee el hover
    const dropdownItems = wrapper.findAll('.dropdown-menu .dropdown-item')
    expect(dropdownItems.length).toBe(3)
    for (const item of dropdownItems) {
      expect(item.classes()).not.toContain('text-body')
    }

    // Punto 8: Gestión de Usuarios en sidebar utiliza UserCogIcon
    const usersNavLink = wrapper.find('a[href="/usuarios"]')
    expect(usersNavLink.exists()).toBe(true)
    expect(usersNavLink.findComponent({ name: 'UserCogIcon' }).exists()).toBe(true)
    expect(usersNavLink.findComponent({ name: 'ShieldCheckIcon' }).exists()).toBe(false)
  })

  it('TerminalMarcacionView muestra nombres, cargos y CI reales de mockData en Últimas Marcaciones', async () => {
    const wrapper = mount(TerminalMarcacionView, {
      global: { plugins: [pinia] },
    })
    wrappers.push(wrapper)

    await vi.advanceTimersByTimeAsync(500)
    await flushPromises()

    const directora = mockPersonal.find((p) => p.id_personal === 1)
    const texto = wrapper.text()
    expect(texto).toContain(directora.nombres)
    expect(texto).toContain(`CI: ${directora.ci}`)
  })

  it('asistenciaService enriquece registros antiguos sin nombre_funcionario desde personalService', async () => {
    const d = new Date()
    const fechaISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    localStorage.setItem(
      'biocheck_asistencia_data',
      JSON.stringify([
        {
          id_asistencia: 99,
          id_personal: 1,
          fecha: fechaISO,
          hora_marcada: '07:55:00',
          tipo_marca: 'Entrada',
          estado_asistencia: 'Puntual',
        },
      ]),
    )

    const carga = asistenciaService.listarMarcaciones(fechaISO)
    await vi.runAllTimersAsync()
    const lista = await carga

    expect(lista).toHaveLength(1)
    expect(lista[0].nombre_funcionario).toContain('Betty')
    expect(lista[0].ci).toBe('3055891')
    expect(lista[0].cargo).toContain('Director')
  })

  it('JustificacionesView muestra el estado y cantidad de días desde las propiedades del modelo', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id_personal: 1,
      id_rol: 1,
      rol: 'Directora',
    }

    const wrapper = mount(JustificacionesView, {
      global: { plugins: [pinia] },
    })
    wrappers.push(wrapper)

    await vi.runAllTimersAsync()
    await flushPromises()

    const html = wrapper.html()
    expect(html).toContain('5 día(s)')
    expect(html).toContain('2 día(s)')
    expect(html).toContain('Aprobada')
    expect(html).toContain('Pendiente')
    expect(html).toContain('Rechazada')
    // Solo Directora ve el botón Dictaminar
    expect(html).toContain('Dictaminar')

    // Abrir Nueva Solicitud y verificar input file real sin "undefined días"
    const btnNueva = wrapper.findAll('button').find((b) => b.text().includes('Nueva Solicitud'))
    expect(btnNueva).toBeTruthy()
    await btnNueva.trigger('click')
    await flushPromises()
    const modalNueva = document.body.querySelector('.modal')
    expect(modalNueva).toBeTruthy()
    const inputArchivo = modalNueva.querySelector('input[type="file"]')
    expect(inputArchivo).toBeTruthy()
    expect(modalNueva.textContent).toContain('Máx. 5 MB')
    expect(modalNueva.textContent).not.toContain('undefined')

    // Rechazar archivo vacío (0 bytes)
    const archivoVacio = new File([], 'vacio.pdf', { type: 'application/pdf' })
    Object.defineProperty(inputArchivo, 'files', { value: [archivoVacio], configurable: true })
    inputArchivo.dispatchEvent(new Event('change'))
    await flushPromises()
    expect(modalNueva.textContent).toContain('está vacío (0 bytes)')

    // Rechazar archivo superior a 5 MB indicando su peso real
    const archivoPesado = new File([new Uint8Array(6 * 1024 * 1024)], 'pesado.pdf', {
      type: 'application/pdf',
    })
    Object.defineProperty(inputArchivo, 'files', { value: [archivoPesado], configurable: true })
    inputArchivo.dispatchEvent(new Event('change'))
    await flushPromises()
    expect(modalNueva.textContent).toContain('6.00 MB')
    expect(modalNueva.textContent).toContain('supera el tamaño máximo permitido de 5 MB')

    modalNueva.querySelector('button.btn-close').click()
    await flushPromises()

    // Administrador no puede dictaminar (exclusivo Directora)
    authStore.user = { id_personal: 25, id_rol: 3, rol: 'Administrador' }
    await flushPromises()
    expect(wrapper.html()).not.toContain('Dictaminar')
  })

  it('PersonalView alinea a la derecha Imprimir Ficha y el botón de cierre en el modal de Ficha Institucional', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const wrapper = mount(PersonalView, {
      global: { plugins: [pinia] },
    })
    wrappers.push(wrapper)

    await vi.runAllTimersAsync()
    await flushPromises()

    const verFichaBtn = wrapper.find('button[title="Ver Ficha Laboral Imprimible"]')
    expect(verFichaBtn.exists()).toBe(true)
    await verFichaBtn.trigger('click')
    await flushPromises()

    const fichaHeader = Array.from(document.body.querySelectorAll('.modal-header')).find((h) =>
      h.textContent?.includes('Ficha Institucional de Personal'),
    )
    expect(fichaHeader).toBeTruthy()
    expect(fichaHeader.classList.contains('justify-content-between')).toBe(true)

    const actionsGroup = fichaHeader.querySelector('.ms-auto')
    expect(actionsGroup).toBeTruthy()
    expect(actionsGroup.textContent).toContain('Imprimir Ficha')
    expect(actionsGroup.querySelector('button.btn-close')).toBeTruthy()
  })

  it('Auditoria.js y AuditoriaView usan texto Limpiar filtros, filtro value="Info" y badge legible bg-info-subtle', async () => {
    const eventoInfo = new Auditoria({ nivel_severidad: 'Info' })
    const eventoInformativo = new Auditoria({ nivel_severidad: 'Informativo' })
    expect(eventoInfo.esInformativo).toBe(true)
    expect(eventoInformativo.esInformativo).toBe(true)

    const wrapper = mount(AuditoriaView, {
      global: { plugins: [pinia] },
    })
    wrappers.push(wrapper)

    await vi.runAllTimersAsync()
    await flushPromises()

    const clearBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Limpiar filtros')
    expect(clearBtn).toBeTruthy()

    const options = wrapper.findAll('select option').map((o) => o.attributes('value'))
    expect(options).toContain('Info')
    expect(options).not.toContain('Informativo')

    const infoBadges = wrapper.findAll('td span.badge.bg-info-subtle.text-info-emphasis')
    expect(infoBadges.length).toBeGreaterThan(0)
    expect(infoBadges[0].text()).toBe('Info')

    // Verificar modal de detalle con etiqueta natural "Fecha y Hora" (sin "Timestamp UTC")
    const btnVerDetalle = wrapper.find('button[title="Ver detalle completo del evento"]')
    expect(btnVerDetalle.exists()).toBe(true)
    await btnVerDetalle.trigger('click')
    await flushPromises()
    const modalDetalleTexto = document.body.querySelector('.modal')?.textContent || ''
    expect(modalDetalleTexto).toContain('Fecha y Hora:')
    expect(modalDetalleTexto).not.toContain('Timestamp UTC')
    expect(modalDetalleTexto).toContain('Rol Institucional:')
  })
})
