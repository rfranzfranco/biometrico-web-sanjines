import { createApp } from 'vue'
import { createPinia } from 'pinia'

// Estilos y componentes interactivos oficiales de Bootstrap 5 + Bootstrap Icons
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import 'bootstrap-icons/font/bootstrap-icons.css'

// Estilos institucionales personalizados y micro-interacciones
import './assets/main.css'

import App from './App.vue'
import router from './router'
import { useTheme } from './composables/useTheme'
import { sincronizarVersionMockStorage } from './data/mockData'
import { useAuthStore } from './stores/authStore'
import {
  setUnauthorizedHandler,
  setPasswordChangeRequiredHandler,
} from './utils/apiClient'

// Limpiar caché demo obsoleta si cambió la versión de la semilla local
sincronizarVersionMockStorage()

const app = createApp(App)

app.use(createPinia())
app.use(router)

const authStore = useAuthStore()

function redirigirPorSesionExpirada({ reason = 'expired' } = {}) {
  authStore.cerrarSesionLocal()
  const rutaActual = router.currentRoute.value
  const codigoMotivo = reason === 'inactive' ? 'inactive' : '1'

  if (rutaActual?.name === 'login') {
    if (rutaActual.query?.expired !== codigoMotivo) {
      router.replace({
        name: 'login',
        query: { ...rutaActual.query, expired: codigoMotivo },
      })
    }
    return
  }

  const query = { expired: codigoMotivo }
  if (rutaActual?.fullPath && !rutaActual.fullPath.startsWith('/login')) {
    query.redirect = rutaActual.fullPath
  }
  router.replace({ name: 'login', query })
}

// Interceptar HTTP 401 / cuenta suspendida y vencimiento automático del JWT
setUnauthorizedHandler(redirigirPorSesionExpirada)
setPasswordChangeRequiredHandler(() => {
  authStore.marcarCambioContrasenaObligatorio()
  if (router.currentRoute.value?.name !== 'cambiar-password') {
    router.replace({ name: 'cambiar-password' })
  }
})
authStore.registrarCallbackExpiracion(redirigirPorSesionExpirada)

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    if (authStore.isAuthenticated && !authStore.verificarVigenciaSesion()) {
      redirigirPorSesionExpirada({ reason: 'expired' })
    }
  })
}

// Inicializar tema claro / oscuro persistido
const { initTheme } = useTheme()
initTheme()

app.mount('#app')
