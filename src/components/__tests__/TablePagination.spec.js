import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('/images/icono_joseIgnacioSanjines.ico', () => ({
  default: '/images/icono_joseIgnacioSanjines.ico',
}))

import { ref, nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { usePagination } from '../../composables/usePagination.js'
import TablePagination from '../TablePagination.vue'
import PersonalView from '../../views/PersonalView.vue'
import UsuariosView from '../../views/UsuariosView.vue'
import AuditoriaView from '../../views/AuditoriaView.vue'
import JustificacionesView from '../../views/JustificacionesView.vue'
import MonitoreoView from '../../views/MonitoreoView.vue'
import HorariosView from '../../views/HorariosView.vue'
import ReportesView from '../../views/ReportesView.vue'
import InicioView from '../../views/InicioView.vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import { useAuthStore } from '../../stores/authStore.js'
import { usePersonalStore } from '../../stores/personalStore.js'
import { useAuditoriaStore } from '../../stores/auditoriaStore.js'
import { useInicioStore } from '../../stores/inicioStore.js'
import { Auditoria } from '../../models/Auditoria.js'
import { auditoriaService } from '../../services/auditoriaService.js'

describe('Etapa 9.2: Composable usePagination y componente TablePagination', () => {
  const wrappers = []
  let pinia

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    pinia = createPinia()
    setActivePinia(pinia)
  })

  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
    document.body.innerHTML = ''
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('usePagination calcula rangos, navega páginas, cambia tamaño y reacciona a filtros y reducciones', async () => {
    const items = ref(Array.from({ length: 35 }, (_, i) => ({ id: i + 1 })))
    const filtro = ref('')

    const pag = usePagination(items, {
      initialPageSize: 10,
      resetDeps: [filtro],
    })

    expect(pag.totalItems.value).toBe(35)
    expect(pag.totalPages.value).toBe(4)
    expect(pag.startItem.value).toBe(1)
    expect(pag.endItem.value).toBe(10)
    expect(pag.paginatedItems.value).toHaveLength(10)
    expect(pag.paginatedItems.value[0].id).toBe(1)
    expect(pag.hasPrev.value).toBe(false)
    expect(pag.hasNext.value).toBe(true)

    pag.nextPage()
    expect(pag.currentPage.value).toBe(2)
    expect(pag.startItem.value).toBe(11)
    expect(pag.endItem.value).toBe(20)
    expect(pag.paginatedItems.value[0].id).toBe(11)

    pag.lastPage()
    expect(pag.currentPage.value).toBe(4)
    expect(pag.paginatedItems.value).toHaveLength(5)
    expect(pag.startItem.value).toBe(31)
    expect(pag.endItem.value).toBe(35)
    expect(pag.hasNext.value).toBe(false)

    // Si la lista se reduce por debajo de la página activa, ajusta automáticamente
    items.value = items.value.slice(0, 12)
    await nextTick()
    expect(pag.totalPages.value).toBe(2)
    expect(pag.currentPage.value).toBe(2)
    expect(pag.paginatedItems.value).toHaveLength(2)

    // Cambiar un filtro dependiente reinicia a la página 1
    filtro.value = 'docente'
    await nextTick()
    expect(pag.currentPage.value).toBe(1)

    // Cambiar tamaño de página reinicia a página 1
    pag.goToPage(2)
    expect(pag.currentPage.value).toBe(2)
    pag.setPageSize(25)
    await nextTick()
    expect(pag.pageSize.value).toBe(25)
    expect(pag.currentPage.value).toBe(1)
    expect(pag.totalPages.value).toBe(1)

    // Lista vacía
    items.value = []
    await nextTick()
    expect(pag.totalItems.value).toBe(0)
    expect(pag.totalPages.value).toBe(1)
    expect(pag.startItem.value).toBe(0)
    expect(pag.endItem.value).toBe(0)
    expect(pag.paginatedItems.value).toEqual([])
  })

  it('TablePagination renderiza modo completo accesible con elipsis, selector etiquetado y clase .no-print', async () => {
    const wrapper = mount(TablePagination, {
      props: {
        currentPage: 5,
        totalPages: 10,
        totalItems: 100,
        pageSize: 10,
        pageSizeOptions: [10, 15, 25, 50],
        itemLabel: 'funcionarios',
        ariaLabel: 'Paginación de funcionarios',
      },
    })
    wrappers.push(wrapper)

    expect(wrapper.find('.no-print').exists()).toBe(true)
    expect(wrapper.text()).toContain('Mostrando 41–50 de 100 funcionarios')

    const nav = wrapper.find('nav')
    expect(nav.attributes('aria-label')).toBe('Paginación de funcionarios')

    const activeBtn = wrapper.find('button[aria-current="page"]')
    expect(activeBtn.exists()).toBe(true)
    expect(activeBtn.text()).toBe('5')

    // Dos elipsis visibles alrededor de la ventana central (1 ... 4 5 6 ... 10)
    const ellipses = wrapper.findAll('span.page-link[aria-hidden="true"]')
    expect(ellipses.length).toBe(2)

    // Asociación explícita label[for] -> select[id]
    const label = wrapper.find('label')
    const select = wrapper.find('select')
    expect(label.attributes('for')).toBeTruthy()
    expect(label.attributes('for')).toBe(select.attributes('id'))

    // Emitir cambio de página y tamaño
    await wrapper.find('button[aria-label="Página siguiente"]').trigger('click')
    expect(wrapper.emitted('update:currentPage')?.[0]).toEqual([6])

    await select.setValue('25')
    expect(wrapper.emitted('update:pageSize')?.[0]).toEqual([25])
  })

  it('TablePagination en modo compacto se oculta con una sola página y navega con varias páginas', async () => {
    const single = mount(TablePagination, {
      props: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 4,
        pageSize: 6,
        compact: true,
      },
    })
    wrappers.push(single)
    expect(single.find('nav').exists()).toBe(false)

    const multi = mount(TablePagination, {
      props: {
        currentPage: 1,
        totalPages: 5,
        totalItems: 35,
        pageSize: 8,
        compact: true,
        ariaLabel: 'Paginación de directorio',
      },
    })
    wrappers.push(multi)
    expect(multi.find('.no-print').exists()).toBe(true)
    expect(multi.text()).toContain('1–8 de 35')
    expect(multi.text()).toContain('1 / 5')
    expect(multi.find('select').exists()).toBe(false)
    expect(multi.find('button[aria-label="Página anterior"]').attributes('disabled')).toBeDefined()

    await multi.find('button[aria-label="Página siguiente"]').trigger('click')
    expect(multi.emitted('update:currentPage')?.[0]).toEqual([2])
  })

  it('PersonalView pagina de 10 en 10 manteniendo el total filtrado de 35 funcionarios y reinicia al filtrar', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const wrapper = mount(PersonalView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(wrapper.text()).toContain('35 funcionarios')
    expect(wrapper.text()).toContain('Mostrando 1–10 de 35 funcionarios')
    expect(wrapper.findAll('tbody tr')).toHaveLength(10)

    // Avanzar a página 2
    await wrapper.find('button[aria-label="Página 2"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Mostrando 11–20 de 35 funcionarios')
    expect(wrapper.findAll('tbody tr')).toHaveLength(10)

    // Al filtrar desde el store, reinicia a página 1
    const personalStore = usePersonalStore()
    personalStore.filtroTexto = 'Betty'
    await flushPromises()
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('Mostrando 1–1 de 1 funcionarios')
  })

  it('HorariosView pagina su directorio lateral en modo compacto (8 por página) manteniendo KPIs globales', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const wrapper = mount(HorariosView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    const aside = wrapper.find('aside.sidebar-directorio')
    expect(aside.exists()).toBe(true)
    expect(aside.text()).toContain('35 funcionarios')
    expect(aside.text()).toContain('1–8 de 35')
    expect(aside.text()).toContain('1 / 5')
    expect(aside.findAll('div[role="button"]')).toHaveLength(8)

    await aside.find('button[aria-label="Página siguiente"]').trigger('click')
    await flushPromises()
    expect(aside.text()).toContain('9–16 de 35')
    expect(aside.text()).toContain('2 / 5')
    expect(aside.findAll('div[role="button"]')).toHaveLength(8)
  })

  it('ReportesView pagina de 10 en 10 en pantalla pero despliega todas las filas al imprimir', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 1, id_personal: 1, id_rol: 1, rol: 'Directora' }

    const wrapper = mount(ReportesView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(wrapper.findAll('tbody tr')).toHaveLength(10)
    expect(wrapper.text()).toContain('Mostrando 1–10 de 35 funcionarios')

    let filasDuranteImpresion = 0
    vi.spyOn(window, 'print').mockImplementation(() => {
      filasDuranteImpresion = wrapper.findAll('tbody tr').length
    })

    const btnImprimir = wrapper.find('button[title="Imprimir planilla ministerial con firmas"]')
    await btnImprimir.trigger('click')
    await flushPromises()

    expect(filasDuranteImpresion).toBe(35)
    // Al finalizar la impresión vuelve a 10 filas paginadas
    expect(wrapper.findAll('tbody tr')).toHaveLength(10)
  })

  it('InicioView pagina en modo compacto (6 por página) cuando una pestaña operativa supera 6 registros', async () => {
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
    authStore.user = { id_usuario: 1, id_personal: 1, id_rol: 1, rol: 'Directora' }

    const wrapper = mount(InicioView, { global: { plugins: [pinia, testRouter] } })
    wrappers.push(wrapper)

    const inicioStore = useInicioStore()
    for (let i = 0; i < 20 && (!inicioStore.resumen || inicioStore.cargando); i += 1) {
      await vi.advanceTimersByTimeAsync(100)
      await flushPromises()
    }

    // Inyectar 10 pendientes para comprobar el modo compacto (6 por página)
    inicioStore.resumen = {
      ...inicioStore.resumen,
      listasOperativas: {
        ...inicioStore.resumen.listasOperativas,
        pendientesPorMarcar: Array.from({ length: 10 }, (_, idx) => ({
          id_personal: 100 + idx,
          nombreCompleto: `Docente Prueba ${idx + 1}`,
          iniciales: 'DP',
          cargo: 'Docente de Aula',
          hora_entrada_oficial: '08:00',
          tiene_huella: idx % 2 === 0,
        })),
      },
    }
    await flushPromises()

    expect(wrapper.text()).toContain('Faltan por marcar (10)')
    expect(wrapper.text()).toContain('1–6 de 10')
    expect(wrapper.text()).toContain('1 / 2')
    expect(wrapper.findAll('tbody tr')).toHaveLength(6)

    const navPendientes = wrapper.find('nav[aria-label="Paginación de funcionarios pendientes por marcar"]')
    await navPendientes.find('button[aria-label="Página siguiente"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('7–10 de 10')
    expect(wrapper.text()).toContain('2 / 2')
    expect(wrapper.findAll('tbody tr')).toHaveLength(4)
  })

  it('AuditoriaView pagina de 15 en 15, exporta el conjunto filtrado completo e imprime todas las filas', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const wrapper = mount(AuditoriaView, { global: { plugins: [pinia] } })
    wrappers.push(wrapper)
    await vi.runAllTimersAsync()
    await flushPromises()

    const auditoriaStore = useAuditoriaStore()
    auditoriaStore.eventos = Array.from(
      { length: 22 },
      (_, idx) =>
        new Auditoria({
          id_auditoria: idx + 1,
          fecha_hora: `2026-11-18 08:${String(idx).padStart(2, '0')}:00`,
          modulo: 'Personal',
          accion: 'UPDATE',
          nombre_usuario: 'admin',
          nivel_severidad: 'Info',
          descripcion: `Evento prueba ${idx + 1}`,
          ip_origen: '127.0.0.1',
        }),
    )
    await flushPromises()

    expect(wrapper.findAll('tbody tr')).toHaveLength(15)
    expect(wrapper.text()).toContain('Mostrando 1–15 de 22 eventos')

    const spyCsv = vi.spyOn(auditoriaService, 'exportarBitacoraCSV').mockImplementation(() => {})
    const btnCsv = wrapper.find('button[title="Exportar archivo CSV de bitácora"]')
    await btnCsv.trigger('click')
    expect(spyCsv).toHaveBeenCalledTimes(1)
    expect(spyCsv.mock.calls[0][0]).toHaveLength(22)

    let filasImpresas = 0
    vi.spyOn(window, 'print').mockImplementation(() => {
      filasImpresas = wrapper.findAll('tbody tr').length
    })
    await wrapper.find('button[title="Imprimir acta oficial de auditoría"]').trigger('click')
    await flushPromises()
    expect(filasImpresas).toBe(22)
    expect(wrapper.findAll('tbody tr')).toHaveLength(15)
  })

  it('UsuariosView, JustificacionesView y MonitoreoView montan TablePagination sin romper listados', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_usuario: 3, id_personal: 25, id_rol: 3, rol: 'Administrador' }

    const uWrapper = mount(UsuariosView, { global: { plugins: [pinia] } })
    const jWrapper = mount(JustificacionesView, { global: { plugins: [pinia] } })
    const mWrapper = mount(MonitoreoView, { global: { plugins: [pinia] } })
    wrappers.push(uWrapper, jWrapper, mWrapper)

    await vi.runAllTimersAsync()
    await flushPromises()

    expect(uWrapper.find('nav[aria-label="Paginación de cuentas de usuario"]').exists()).toBe(true)
    expect(jWrapper.find('nav[aria-label="Paginación de justificaciones y licencias"]').exists()).toBe(true)
    expect(mWrapper.find('nav[aria-label="Paginación de monitoreo de asistencia"]').exists()).toBe(true)
  })
})
