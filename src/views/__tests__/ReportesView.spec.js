import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ReportesView from '../ReportesView.vue'
import { useAuthStore } from '../../stores/authStore.js'
import { useReporteStore } from '../../stores/reporteStore.js'
import { reporteService } from '../../services/reporteService.js'

describe('Módulo Planillas y Reportes (/asistencia)', () => {
  let wrapper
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
    if (wrapper) {
      wrapper.unmount()
      wrapper = null
    }
    vi.useRealTimers()
    localStorage.clear()
    document.body.className = ''
    document.body.style.overflow = ''
  })

  it('expone planillaCompleta en useReporteStore incluso para el rol docente', async () => {
    const authStore = useAuthStore()
    authStore.user = { id_personal: 2, id_rol: 4 }

    const reporteStore = useReporteStore()
    expect(authStore.isDocente).toBe(true)
    expect(Array.isArray(reporteStore.planillaCompleta)).toBe(true)

    const carga = reporteStore.cargarPlanilla()
    await vi.runAllTimersAsync()
    await carga

    expect(reporteStore.planillaCompleta.length).toBeGreaterThan(1)
    expect(reporteStore.planillaBase.length).toBe(1)
    expect(reporteStore.planillaBase[0].id_personal).toBe(2)
  })

  it('retorna resumen y registros diarios compatibles en obtenerExtractoDetallado', async () => {
    const promise = reporteService.obtenerExtractoDetallado(1, 11, 2026)
    await vi.runAllTimersAsync()
    const extracto = await promise

    expect(extracto.funcionario?.id_personal).toBe(1)
    expect(typeof extracto.diasTrabajados).toBe('number')
    expect(typeof extracto.porcentaje).toBe('number')
    expect(typeof extracto.minutosAtraso).toBe('number')
    expect(typeof extracto.licencias).toBe('number')
    expect(Array.isArray(extracto.dias)).toBe(true)
    expect(extracto.dias.length).toBeGreaterThan(0)
    expect(extracto.dias).toEqual(extracto.registros)

    const primerDia = extracto.dias[0]
    expect(primerDia).toHaveProperty('fecha')
    expect(primerDia).toHaveProperty('diaSemana')
    expect(primerDia).toHaveProperty('estado')
    expect(primerDia).toHaveProperty('horaEntrada')
    expect(primerDia).toHaveProperty('horaSalida')
  })

  it('renderiza ReportesView sin errores y abre el modal de extracto detallado', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id_personal: 1,
      nombres: 'Betty',
      apellido_paterno: 'Cortez',
      rol: 'Directora',
    }

    wrapper = mount(ReportesView, {
      global: {
        plugins: [pinia],
      },
    })

    await vi.runAllTimersAsync()
    await flushPromises()

    expect(wrapper.text()).toContain('Planillas y Reportes de Asistencia')
    expect(wrapper.text()).toContain('SIE 81230110')
    expect(wrapper.text()).toContain('Código SIE: 81230110')
    expect(wrapper.text()).not.toContain('Código SIE: 40112')
    expect(wrapper.text()).toContain('No aplica (Administrativo)')
    expect(wrapper.text()).toContain('Exportar Excel')
    expect(wrapper.text()).toContain('Exportar PDF')
    expect(wrapper.text()).toContain('Lic. Betty Cortez Choque')
    expect(wrapper.text()).toContain('Lic. Florentino Marza Martinez')

    const filas = wrapper.findAll('tbody tr')
    expect(filas.length).toBeGreaterThan(1)

    const botonDias = wrapper.find('tbody tr button')
    expect(botonDias.exists()).toBe(true)

    await botonDias.trigger('click')
    await vi.runAllTimersAsync()
    await flushPromises()

    const modal = document.querySelector('.modal')
    expect(modal).not.toBeNull()
    expect(modal.textContent).toContain('Extracto Mensual Detallado de Asistencia')

    const filasModal = modal.querySelectorAll('tbody tr')
    expect(filasModal.length).toBeGreaterThan(0)

    const botonCerrar = modal.querySelector('.modal-footer button')
    botonCerrar.click()
    await flushPromises()

    expect(document.querySelector('.modal')).toBeNull()
  })

  it('renderiza ReportesView sin errores para rol docente resolviendo firmas desde planillaCompleta', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id_personal: 2,
      id_rol: 4,
      nombres: 'Carmen Antonieta',
      apellido_paterno: 'Mamani',
    }

    wrapper = mount(ReportesView, {
      global: {
        plugins: [pinia],
      },
    })

    await vi.runAllTimersAsync()
    await flushPromises()

    expect(wrapper.text()).toContain('Historial de Asistencias')
    expect(wrapper.text()).toContain('SIE 81230110')
    expect(wrapper.text()).not.toContain('Exportar Excel')
    expect(wrapper.text()).not.toContain('Exportar PDF')
    expect(wrapper.text()).toContain('Lic. Betty Cortez Choque')
    expect(wrapper.text()).toContain('Lic. Florentino Marza Martinez')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })
})
