// Polyfills mínimos de navegador para ejecutar componentes @animate-ui/vue / motion-v en jsdom
if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    })
  }

  if (!window.IntersectionObserver) {
    class IntersectionObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.IntersectionObserver = IntersectionObserverMock
    globalThis.IntersectionObserver = IntersectionObserverMock
  }

  if (!window.ResizeObserver) {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.ResizeObserver = ResizeObserverMock
    globalThis.ResizeObserver = ResizeObserverMock
  }
}
