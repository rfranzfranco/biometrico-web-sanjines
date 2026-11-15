import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import * as IconsCatalog from '../icons'

const { AnimateIcon, ...iconComponents } = IconsCatalog

describe('Catálogo Animate UI Vue Icons', () => {
  const wrappers = []

  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
    vi.restoreAllMocks()
  })

  it('exporta AnimateIcon y los 64 componentes de iconos utilizados por el sistema', () => {
    expect(AnimateIcon).toBeDefined()
    const nombres = Object.keys(iconComponents)
    expect(nombres).toHaveLength(64)
    for (const nombre of nombres) {
      expect(nombre.endsWith('Icon')).toBe(true)
    }
  })

  it.each(Object.entries(iconComponents))(
    'renderiza %s con SVG válido y tamaño solicitado sin advertencias',
    (nombre, ComponenteIcono) => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = mount(ComponenteIcono, {
        props: { size: 22 },
      })
      wrappers.push(wrapper)

      const svg = wrapper.find('svg')
      expect(svg.exists(), `${nombre} debe renderizar un <svg>`).toBe(true)
      expect(svg.attributes('width')).toBe('22')
      expect(svg.attributes('height')).toBe('22')
      expect(
        svg.findAll('path, circle, rect, line, polyline, polygon').length,
        `${nombre} debe contener geometría vectorial`,
      ).toBeGreaterThan(0)

      expect(warnSpy).not.toHaveBeenCalled()
      expect(errorSpy).not.toHaveBeenCalled()
    },
  )

  it('permite envolver un botón con AnimateIcon as-child sin nodos intermedios', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const HostButton = defineComponent({
      render() {
        return h('div', { class: 'btn-group' }, [
          h(
            AnimateIcon,
            { animateOnHover: true, animateOnTap: true, asChild: true },
            {
              default: () =>
                h('button', { type: 'button', class: 'btn btn-primary' }, [
                  h(iconComponents.FingerprintIcon, { size: 18 }),
                ]),
            },
          ),
        ])
      },
    })

    const wrapper = mount(HostButton)
    wrappers.push(wrapper)

    const groupEl = wrapper.find('.btn-group').element
    expect(groupEl.children).toHaveLength(1)
    expect(groupEl.firstElementChild?.tagName).toBe('BUTTON')
    expect(wrapper.find('button svg').exists()).toBe(true)
    expect(warnSpy).not.toHaveBeenCalled()
  })
})
