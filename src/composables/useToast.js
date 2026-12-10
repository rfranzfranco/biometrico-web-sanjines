// Cola reactiva global de notificaciones toast temporales consumida por BsToastContainer.
import { ref } from 'vue'

const toasts = ref([])
let nextToastId = 1

export function useToast() {
  function mostrarToast(mensaje, tipo = 'success', duracion = 3800) {
    const id = nextToastId++
    toasts.value.push({
      id,
      mensaje,
      tipo,
    })

    if (duracion > 0) {
      setTimeout(() => {
        cerrarToast(id)
      }, duracion)
    }
  }

  function cerrarToast(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return {
    toasts,
    mostrarToast,
    cerrarToast,
  }
}
