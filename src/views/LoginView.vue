<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useTheme } from '../composables/useTheme'
import {
  AnimateIcon,
  UserIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  SunIcon,
  MoonIcon,
  CircleCheckIcon,
  TriangleAlertIcon,
  ArrowRightIcon,
  FingerprintIcon,
  ClockIcon,
  CircleQuestionMarkIcon,
} from '../components/animate-ui/icons'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { isDark, toggleTheme } = useTheme()

const username = ref(
  typeof route.query.email === 'string' ? route.query.email.trim().toLowerCase() : '',
)
const password = ref('')
const passwordVisible = ref(false)
const recordarme = ref(true)
const cargando = ref(false)
const mensajeError = ref('')
const avisoSesionDescartado = ref(false)

watch(
  () => route.query.email,
  (nuevoEmail) => {
    if (typeof nuevoEmail === 'string' && nuevoEmail.trim()) {
      username.value = nuevoEmail.trim().toLowerCase()
    }
  },
)

watch(
  () => route.query.expired,
  () => {
    avisoSesionDescartado.value = false
  },
)

const avisoSesion = computed(() => {
  if (avisoSesionDescartado.value || mensajeError.value) return null
  const motivo = String(route.query.expired || '')
  if (motivo === '1' || motivo === 'expired') {
    return {
      clase: 'alert-warning',
      texto: 'Tu sesión expiró por tiempo límite de seguridad. Vuelve a iniciar sesión para continuar.',
    }
  }
  if (motivo === 'inactive') {
    return {
      clase: 'alert-danger',
      texto: 'Tu cuenta institucional fue inactivada o suspendida. Contacta al Administrador.',
    }
  }
  return null
})

function obtenerDestinoSeguro(rawRedirect) {
  if (typeof rawRedirect !== 'string') return '/'
  const limpio = rawRedirect.trim()
  if (!limpio.startsWith('/') || limpio.startsWith('//') || limpio.startsWith('/login')) {
    return '/'
  }
  return limpio
}

function togglePasswordVisibility() {
  passwordVisible.value = !passwordVisible.value
}

// Perfiles de demostración (cuentas semilla institucionales)
const rolesDemo = [
  { id: 'docente@sanjines1.edu.bo', nombre: 'Docente', pass: 'admin123' },
  { id: 'directora@sanjines1.edu.bo', nombre: 'Directora', pass: 'admin123' },
  { id: 'secretaria@sanjines1.edu.bo', nombre: 'Secretaria', pass: 'admin123' },
  { id: 'admin@sanjines1.edu.bo', nombre: 'Admin', pass: 'admin123' },
]

function cargarCredenciales(usr, pass) {
  username.value = usr
  password.value = pass
  mensajeError.value = ''
  avisoSesionDescartado.value = true
}

async function manejarLogin() {
  if (!username.value.trim() || !password.value.trim()) {
    mensajeError.value = 'Por favor introduzca su correo electrónico y contraseña.'
    return
  }

  cargando.value = true
  mensajeError.value = ''
  avisoSesionDescartado.value = true

  try {
    const resultado = await authStore.login(username.value, password.value)
    if (resultado.success) {
      if (resultado.usuario?.debe_cambiar_contrasena) {
        router.push({ name: 'cambiar-password' })
      } else {
        const destino = obtenerDestinoSeguro(route.query.redirect)
        router.push(destino)
      }
    } else {
      mensajeError.value =
        resultado.error ||
        resultado.message ||
        'Credenciales incorrectas. Verifique e intente nuevamente.'
    }
  } catch (err) {
    mensajeError.value = err?.message || 'Ocurrió un error al procesar el ingreso al sistema.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <main class="min-vh-100 d-flex flex-column bg-body position-relative select-none">
    <!-- Conmutador Flotante de Tema Claro / Oscuro -->
    <div class="position-absolute top-0 end-0 p-3" style="z-index: 100">
      <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 rounded-pill px-3 shadow-xs bg-body"
          @click="toggleTheme"
          :title="isDark ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
        >
          <component
            :is="isDark ? SunIcon : MoonIcon"
            :size="16"
            :class="isDark ? 'text-warning' : 'text-primary'"
          />
          <span class="small fw-semibold">{{ isDark ? 'Claro' : 'Oscuro' }}</span>
        </button>
      </AnimateIcon>
    </div>

    <div class="container-fluid p-0 flex-grow-1 d-flex flex-column flex-lg-row">
      <!-- COLUMNA IZQUIERDA: PANEL INFORMATIVO INSTITUCIONAL (#1E3A8A)           -->
      <section
        class="col-lg-6 d-none d-lg-flex flex-column justify-content-between p-5 text-white position-relative overflow-hidden"
        style="background: linear-gradient(155deg, #1e3a8a 0%, #172554 100%)"
      >
        <!-- Cabecera Institucional Superior -->
        <div class="d-flex align-items-center gap-3">
          <div class="p-2 rounded-4 bg-white shadow-sm d-flex align-items-center justify-content-center" style="width: 54px; height: 54px">
            <img
              src="/images/icono_joseIgnacioSanjines.ico"
              alt="Escudo U.E. Sanjinés 1"
              style="width: 40px; height: 40px; object-fit: contain"
            />
          </div>
          <div>
            <span class="d-block fw-extrabold fs-5 lh-1 tracking-tight">U.E. SANJINÉS 1</span>
            <small class="text-white-75 text-uppercase tracking-wider fw-semibold" style="font-size: 0.7rem">
              BioCheck · Control Biométrico DDE Oruro
            </small>
          </div>
        </div>

        <!-- Cuerpo Central Informativo -->
        <div class="my-auto py-4 max-w-lg">
          <div
            class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill border border-white border-opacity-25 text-white small mb-4"
            style="background-color: rgba(255, 255, 255, 0.1)"
          >
            <span
              class="rounded-circle bg-success d-inline-block"
              style="width: 8px; height: 8px"
            ></span>
            <span class="fw-semibold" style="font-size: 0.76rem">
              Terminal Biométrica Operativa · Turno Regular
            </span>
          </div>

          <h1 class="display-6 fw-extrabold text-white lh-sm mb-3 tracking-tight">
            Puntualidad institucional.<br />
            <span style="color: #7dd3fc" class="fw-medium">
              Registro dactilar en tiempo real.
            </span>
          </h1>

          <p class="text-white-75 fs-6 mb-4 lh-base">
            Plataforma oficial para el control de asistencia del personal docente y administrativo
            de la Unidad Educativa José Ignacio de Sanjinés 1 de Oruro.
          </p>

          <!-- Ventajas Clave -->
          <ul class="list-unstyled d-flex flex-column gap-3 small text-white-90 mb-0">
            <li class="d-flex align-items-center gap-3">
              <span
                class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style="width: 24px; height: 24px; background-color: rgba(255, 255, 255, 0.15); color: #7dd3fc"
              >
                <CircleCheckIcon :size="15" animate :delay="150" />
              </span>
              <span>Identificación biométrica dactilar en menos de 2 segundos</span>
            </li>
            <li class="d-flex align-items-center gap-3">
              <span
                class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style="width: 24px; height: 24px; background-color: rgba(255, 255, 255, 0.15); color: #7dd3fc"
              >
                <CircleCheckIcon :size="15" animate :delay="300" />
              </span>
              <span>Cálculo automático de tolerancias (5 min) y cómputo de demoras</span>
            </li>
            <li class="d-flex align-items-center gap-3">
              <span
                class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style="width: 24px; height: 24px; background-color: rgba(255, 255, 255, 0.15); color: #7dd3fc"
              >
                <CircleCheckIcon :size="15" animate :delay="450" />
              </span>
              <span>Portal de autogestión y verificación de marcaciones para docentes</span>
            </li>
          </ul>
        </div>

        <!-- Pie del Panel Izquierdo: Cita y Widget de Estación Biométrica -->
        <div>
          <blockquote
            class="ps-3 mb-3 text-white-75 small lh-base"
            style="border-left: 2px solid #38bdf8; max-width: 28rem"
          >
            «La puntualidad y la constancia son los pilares donde se edifica la formación de las futuras generaciones.»
            <footer class="mt-1 text-uppercase fw-semibold text-white-50" style="font-size: 0.65rem; letter-spacing: 0.12em">
              U.E. José Ignacio de Sanjinés 1 · Distrito Oruro
            </footer>
          </blockquote>

          <AnimateIcon animate-on-hover as-child>
            <div
              class="p-3 rounded-4 border border-white border-opacity-15 max-w-lg"
              style="background-color: rgba(0, 0, 0, 0.2)"
            >
              <div class="d-flex align-items-center justify-content-between mb-2">
                <div class="d-flex align-items-center gap-3">
                  <div
                    class="p-2 rounded-3 d-flex align-items-center justify-content-center"
                    style="background-color: rgba(255, 255, 255, 0.12); color: #7dd3fc"
                  >
                    <FingerprintIcon :size="24" />
                  </div>
                  <div>
                    <span class="d-block fw-bold text-white text-uppercase" style="font-size: 0.72rem; letter-spacing: 0.05em">
                      Estación de Registro Biométrico
                    </span>
                    <span class="font-monospace text-white-75" style="font-size: 0.68rem">
                      USB HID DigitalPersona 4500 · Protocolo WebSocket
                    </span>
                  </div>
                </div>
                <span class="badge bg-success text-white fw-semibold" style="font-size: 0.65rem">
                  En Línea
                </span>
              </div>

              <div
                class="d-flex align-items-center justify-content-between pt-2 border-top border-white border-opacity-10 font-monospace text-white-75"
                style="font-size: 0.68rem"
              >
                <div class="d-flex align-items-center gap-2">
                  <span class="rounded-circle bg-success d-inline-block" style="width: 6px; height: 6px"></span>
                  <span>07:42 AM · Marcación Puntual</span>
                </div>
                <div class="d-flex align-items-center gap-1">
                  <ClockIcon :size="12" style="color: #7dd3fc" />
                  <span>Tolerancia: 5 min</span>
                </div>
              </div>
            </div>
          </AnimateIcon>
        </div>
      </section>

      <!-- COLUMNA DERECHA: FORMULARIO DE ACCESO INSTITUCIONAL                   -->
      <section class="col-lg-6 d-flex flex-column justify-content-center align-items-center p-4 p-sm-5 my-auto">
        <div class="w-100" style="max-width: 440px">
          <!-- Encabezado Móvil (< lg) -->
          <div class="d-lg-none d-flex align-items-center gap-3 mb-4">
            <div
              class="rounded-4 d-flex align-items-center justify-content-center p-2 shadow-sm"
              style="width: 48px; height: 48px; background-color: #1e3a8a"
            >
              <img
                src="/images/icono_joseIgnacioSanjines.ico"
                alt="Escudo Sanjinés"
                style="width: 34px; height: 34px; object-fit: contain"
              />
            </div>
            <div>
              <span class="d-block fw-extrabold fs-5 text-body lh-1">U.E. SANJINÉS 1</span>
              <small class="text-secondary text-uppercase fw-semibold" style="font-size: 0.7rem; letter-spacing: 0.1em">
                BioCheck · Control Biométrico
              </small>
            </div>
          </div>

          <!-- Tarjeta de Login -->
          <div class="card border shadow-sm rounded-4 p-4 p-sm-5 bg-body">
            <div class="mb-4">
              <h2 class="h3 fw-extrabold text-body tracking-tight mb-1">Bienvenido de nuevo</h2>
              <p class="text-secondary small mb-0">
                Ingrese sus credenciales para abrir la sesión institucional.
              </p>
            </div>

            <!-- Aviso de Sesión Expirada o Inactiva -->
            <div
              v-if="avisoSesion"
              class="alert py-3 px-3 small mb-3 rounded-3 d-flex align-items-center gap-2"
              :class="avisoSesion.clase"
              role="status"
            >
              <ClockIcon :size="16" class="flex-shrink-0" />
              <span class="fw-medium">{{ avisoSesion.texto }}</span>
            </div>

            <!-- Alerta de Error -->
            <div
              v-if="mensajeError"
              class="alert alert-danger py-3 px-3 small mb-3 rounded-3 d-flex align-items-center gap-2"
              role="alert"
            >
              <TriangleAlertIcon :size="16" animate class="flex-shrink-0" />
              <span class="fw-medium">{{ mensajeError }}</span>
            </div>

            <!-- Formulario de Acceso -->
            <form @submit.prevent="manejarLogin" class="d-flex flex-column gap-3" novalidate>
              <div>
                <label class="form-label small fw-semibold text-body mb-2" for="inputUser">
                  Correo Electrónico
                </label>
                <div class="input-group">
                  <span class="input-group-text bg-body-tertiary text-secondary border-end-0 rounded-start-3">
                    <UserIcon :size="17" animate-on-hover complete-on-stop />
                  </span>
                  <input
                    id="inputUser"
                    v-model="username"
                    name="email"
                    type="email"
                    autocomplete="username"
                    spellcheck="false"
                    enterkeyhint="next"
                    class="form-control border-start-0 rounded-end-3 py-2"
                    placeholder="nombre@sanjines1.edu.bo"
                    :disabled="cargando"
                    required
                    autofocus
                  />
                </div>
              </div>

              <div>
                <label class="form-label small fw-semibold text-body mb-2" for="inputPass">
                  Contraseña
                </label>
                <div class="input-group">
                  <span class="input-group-text bg-body-tertiary text-secondary border-end-0 rounded-start-3">
                    <LockIcon :size="17" animate-on-hover complete-on-stop />
                  </span>
                  <input
                    id="inputPass"
                    v-model="password"
                    name="password"
                    :type="passwordVisible ? 'text' : 'password'"
                    autocomplete="current-password"
                    enterkeyhint="done"
                    class="form-control border-start-0 border-end-0 py-2"
                    placeholder="••••••••"
                    :disabled="cargando"
                    required
                  />
                  <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                    <button
                      type="button"
                      class="input-group-text bg-body-tertiary text-secondary border-start-0 rounded-end-3 cursor-pointer"
                      @click="togglePasswordVisibility"
                      :title="passwordVisible ? 'Ocultar contraseña' : 'Ver contraseña'"
                      :aria-label="passwordVisible ? 'Ocultar contraseña' : 'Ver contraseña'"
                    >
                      <component :is="passwordVisible ? EyeOffIcon : EyeIcon" :size="17" />
                    </button>
                  </AnimateIcon>
                </div>
              </div>

              <!-- Recordarme y Ayuda -->
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-1">
                <div class="form-check mb-0">
                  <input
                    id="checkRemember"
                    v-model="recordarme"
                    type="checkbox"
                    class="form-check-input"
                  />
                  <label class="form-check-label small text-secondary cursor-pointer" for="checkRemember">
                    Recordarme en este equipo
                  </label>
                </div>
                <AnimateIcon animate-on-hover complete-on-stop as-child>
                  <span
                    class="small fw-medium d-inline-flex align-items-center gap-1 cursor-pointer"
                    style="color: var(--sanjines-secondary); font-size: 0.78rem"
                    title="Comuníquese con secretaría para restablecer su contraseña"
                  >
                    <CircleQuestionMarkIcon :size="13" />
                    <span>¿Problemas de acceso?</span>
                  </span>
                </AnimateIcon>
              </div>

              <!-- Botón de Envío -->
              <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                <button
                  type="submit"
                  class="btn btn-primary rounded-3 py-3 mt-2 fw-bold d-flex align-items-center justify-content-center gap-2 shadow-sm"
                  :disabled="cargando"
                >
                  <span v-if="cargando" class="spinner-border spinner-border-sm" role="status"></span>
                  <template v-else>
                    <span>INGRESAR AL SISTEMA</span>
                    <ArrowRightIcon :size="18" />
                  </template>
                </button>
              </AnimateIcon>
            </form>

            <!-- Selector de Credenciales de Demostración (4 Perfiles del PRD, sin recuadros rotos) -->
            <div class="mt-4 pt-3 border-top">
              <div class="text-center mb-3">
                <span
                  class="text-secondary fw-bold text-uppercase"
                  style="font-size: 0.68rem; letter-spacing: 0.08em"
                >
                  Acceso Rápido por Perfil (Demostración)
                </span>
              </div>

              <div class="row g-2">
                <div
                  v-for="rol in rolesDemo"
                  :key="rol.id"
                  class="col-6 col-sm-3"
                >
                  <button
                    type="button"
                    class="btn btn-sm w-100 rounded-3 py-2 px-1 d-flex flex-column align-items-center justify-content-center gap-1 transition-surface"
                    :class="
                      username === rol.id
                        ? 'btn-primary text-white shadow-xs'
                        : 'btn-outline-secondary text-body border'
                    "
                    :title="`Cargar credenciales de ${rol.nombre}`"
                    @click="cargarCredenciales(rol.id, rol.pass)"
                  >
                    <span class="fw-bold" style="font-size: 0.75rem">{{ rol.nombre }}</span>
                    <span
                      class="font-monospace"
                      :class="username === rol.id ? 'text-white-75' : 'text-secondary'"
                      style="font-size: 0.62rem"
                    >
                      {{ rol.pass }}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Pie de Página Institucional -->
          <p class="mt-4 mb-0 text-center text-secondary" style="font-size: 0.75rem">
            © 2026 U.E. José Ignacio de Sanjinés 1 · BioCheck Sanjinés v1.0
          </p>
        </div>
      </section>
    </div>
  </main>
</template>
