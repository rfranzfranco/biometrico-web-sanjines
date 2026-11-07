import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import BsModal from '../BsModal.vue'

describe('BsModal.vue - Componente Modal de Bootstrap 5', () => {
  let wrapper

  beforeEach(() => {
    document.body.className = ''
    document.body.style.overflow = ''
  })

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount()
    }
    document.body.className = ''
    document.body.style.overflow = ''
  })

  it('no renderiza el modal cuando modelValue es false', () => {
    wrapper = mount(BsModal, {
      props: {
        modelValue: false,
      },
      slots: {
        default: '<div class="modal-body-test">Contenido de prueba</div>',
      },
    })

    expect(document.querySelector('.modal')).toBeNull()
    expect(document.body.classList.contains('modal-open')).toBe(false)
  })

  it('renderiza la estructura oficial de Bootstrap 5 cuando modelValue es true', async () => {
    wrapper = mount(BsModal, {
      props: {
        modelValue: true,
        size: 'lg',
      },
      slots: {
        default: '<p>Cuerpo del modal de prueba</p>',
      },
    })

    const modal = document.querySelector('.modal')
    expect(modal).not.toBeNull()
    expect(modal.classList.contains('show')).toBe(true)
    expect(modal.classList.contains('d-block')).toBe(true)

    const dialog = document.querySelector('.modal-dialog')
    expect(dialog).not.toBeNull()
    expect(dialog.classList.contains('modal-lg')).toBe(true)
    expect(dialog.classList.contains('modal-dialog-centered')).toBe(true)

    const backdrop = document.querySelector('.modal-backdrop')
    expect(backdrop).not.toBeNull()
    expect(backdrop.classList.contains('show')).toBe(true)

    expect(document.body.classList.contains('modal-open')).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('emite update:modelValue(false) al hacer clic en el backdrop', async () => {
    wrapper = mount(BsModal, {
      props: {
        modelValue: true,
      },
      slots: {
        default: '<div>Contenido</div>',
      },
    })

    const backdrop = document.querySelector('.modal-backdrop')
    backdrop.click()

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })

  it('emite update:modelValue(false) al presionar la tecla Escape', async () => {
    wrapper = mount(BsModal, {
      props: {
        modelValue: true,
      },
    })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })

  it('remueve la clase modal-open de document.body al cerrarse', async () => {
    wrapper = mount(BsModal, {
      props: {
        modelValue: true,
      },
    })

    expect(document.body.classList.contains('modal-open')).toBe(true)

    await wrapper.setProps({ modelValue: false })

    expect(document.body.classList.contains('modal-open')).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })
})
