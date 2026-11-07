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

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Inicializar tema claro / oscuro persistido
const { initTheme } = useTheme()
initTheme()

app.mount('#app')
