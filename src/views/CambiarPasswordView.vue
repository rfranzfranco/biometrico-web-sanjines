<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useTheme } from '../composables/useTheme'
import { useToast } from '../composables/useToast'
import {
  AnimateIcon,
  ArrowRightIcon,
  CircleCheckIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LockIcon,
  LogOutIcon,
  MoonIcon,
  SunIcon,
  TriangleAlertIcon,
} from '../components/animate-ui/icons'

const router = useRouter()
const authStore = useAuthStore()
const { isDark, toggleTheme } = useTheme()
const { mostrarToast } = useToast()

const claveActual = ref('')
const claveNueva = ref('')
const claveConfirmar = ref('')
const verActual = ref(false)
const verNueva = ref(false)
const guardando = ref(false)
const mensajeError = ref('')

const reglas = computed(() => {
  const v = claveNueva.value
  return [
    { id: 'len', texto: 'Mínimo 8 caracteres', ok: v.length >= 8 },
    { id: 'mayus', texto: 'Al menos una letra mayúscula', ok: /[A-Z]/.test(v) },
    { id: 'minus', texto: 'Al menos una letra minúscula', ok: /[a-z]/.test(v) },
    { id: 'num', texto: 'Al menos un número', ok: /\d/.test(v) },
  ]
})

const politicaCumplida = computed(() => reglas.value.every((r) => r.ok))
const noCoincide = computed(
  () => claveConfirmar.value.length > 0 && claveNueva.value !== claveConfirmar.value,
)

async function onGuardarClave() {
  mensajeError.value = ''

  if (!claveActual.value.trim()) {
    mensajeError.value = 'Ingrese la contraseña temporal recibida.'
    return
  }
  if (!politicaCumplida.value) {
    mensajeError.value =
      'La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.'
    return
  }
  if (claveNueva.value !== claveConfirmar.value) {
    mensajeError.value = 'La confirmación no coincide con la nueva contraseña.'
    return
  }
  if (claveNueva.value.trim() === claveActual.value.trim()) {
    mensajeError.value = 'La nueva contraseña debe ser distinta a la contraseña temporal.'
    return
  }

  guardando.value = true
  try {
    const res = await authStore.cambiarPassword({
      clave_actual: claveActual.value.trim(),
      clave_nueva: claveNueva.value.trim(),
    })
    if (res.success) {
      mostrarToast('Contraseña actualizada correctamente. ¡Bienvenido!')
      await router.replace({ name: 'inicio' })
    } else {
      mensajeError.value = res.error || 'No se pudo actualizar la contraseña.'
    }
  } finally {
    guardando.value = false
  }
}

function cerrarSesion() {
  authStore.logout()
  router.replace({ name: 'login' })
}
</script>

<template>
  <main class="min-vh-100 d-flex flex-column justify-content-center align-items-center bg-body p-3 p-sm-4 position-relative select-none">
    <div class="position-absolute top-0 end-0 p-3">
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
    </div>

    <div class="w-100" style="max-width: 460px">
      <div class="card border shadow-sm rounded-4 p-4 p-sm-5 bg-body">
        <div class="d-flex align-items-center gap-3 mb-3">
          <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
            <KeyRoundIcon :size="22" animate />
          </div>
          <div>
            <h1 class="h5 fw-extrabold text-body mb-0">Cambio de Contraseña Obligatorio</h1>
            <small class="text-secondary">U.E. José Ignacio de Sanjinés 1 · Primer ingreso</small>
          </div>
        </div>

        <p class="small text-secondary mb-3">
          Hola <strong class="text-body">{{ authStore.userName || authStore.currentUser?.nombre_usuario }}</strong>.
          Tu contraseña temporal es de un solo uso; define tu contraseña personal definitiva para continuar.
        </p>

        <div
          v-if="mensajeError"
          class="alert alert-danger py-2 px-3 small mb-3 rounded-3 d-flex align-items-center gap-2"
          role="alert"
        >
          <TriangleAlertIcon :size="16" class="flex-shrink-0" />
          <span>{{ mensajeError }}</span>
        </div>

        <form @submit.prevent="onGuardarClave" class="d-flex flex-column gap-3" novalidate>
          <div>
            <label for="otp-actual" class="form-label small fw-semibold text-body mb-1">
              Contraseña Temporal (Actual)
            </label>
            <div class="input-group">
              <span class="input-group-text bg-body-tertiary text-secondary border-end-0">
                <LockIcon :size="16" />
              </span>
              <input
                id="otp-actual"
                v-model="claveActual"
                name="current-password"
                :type="verActual ? 'text' : 'password'"
                autocomplete="current-password"
                enterkeyhint="next"
                class="form-control border-start-0 border-end-0"
                placeholder="Ingrese la contraseña temporal"
                :disabled="guardando"
                required
                autofocus
              />
              <button
                type="button"
                class="input-group-text bg-body-tertiary text-secondary border-start-0 cursor-pointer"
                :aria-label="verActual ? 'Ocultar contraseña temporal' : 'Ver contraseña temporal'"
                @click="verActual = !verActual"
              >
                <component :is="verActual ? EyeOffIcon : EyeIcon" :size="16" />
              </button>
            </div>
          </div>

          <div>
            <label for="otp-nueva" class="form-label small fw-semibold text-body mb-1">
              Nueva Contraseña Definitiva
            </label>
            <div class="input-group">
              <span class="input-group-text bg-body-tertiary text-secondary border-end-0">
                <KeyRoundIcon :size="16" />
              </span>
              <input
                id="otp-nueva"
                v-model="claveNueva"
                name="new-password"
                :type="verNueva ? 'text' : 'password'"
                autocomplete="new-password"
                enterkeyhint="next"
                aria-describedby="politica-clave-lista"
                class="form-control border-start-0 border-end-0"
                placeholder="Mínimo 8 caracteres"
                :disabled="guardando"
                required
              />
              <button
                type="button"
                class="input-group-text bg-body-tertiary text-secondary border-start-0 cursor-pointer"
                :aria-label="verNueva ? 'Ocultar nueva contraseña' : 'Ver nueva contraseña'"
                @click="verNueva = !verNueva"
              >
                <component :is="verNueva ? EyeOffIcon : EyeIcon" :size="16" />
              </button>
            </div>

            <ul id="politica-clave-lista" class="list-unstyled mt-2 mb-0 d-flex flex-column gap-1">
              <li
                v-for="regla in reglas"
                :key="regla.id"
                class="d-flex align-items-center gap-1"
                :class="regla.ok ? 'text-success' : 'text-secondary'"
                style="font-size: 0.75rem"
              >
                <CircleCheckIcon :size="13" />
                <span>{{ regla.texto }}</span>
              </li>
            </ul>
          </div>

          <div>
            <label for="otp-confirmar" class="form-label small fw-semibold text-body mb-1">
              Confirmar Nueva Contraseña
            </label>
            <input
              id="otp-confirmar"
              v-model="claveConfirmar"
              name="confirm-password"
              :type="verNueva ? 'text' : 'password'"
              autocomplete="new-password"
              enterkeyhint="done"
              class="form-control"
              :class="{ 'is-invalid': noCoincide }"
              placeholder="Repita la nueva contraseña"
              :disabled="guardando"
              required
            />
            <div v-if="noCoincide" class="invalid-feedback d-block" style="font-size: 0.75rem">
              Las contraseñas no coinciden.
            </div>
          </div>

          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="submit"
              class="btn btn-primary rounded-3 py-2 fw-bold d-flex align-items-center justify-content-center gap-2 mt-1"
              :disabled="guardando"
            >
              <span v-if="guardando" class="spinner-border spinner-border-sm" role="status"></span>
              <template v-else>
                <span>Guardar contraseña e ingresar</span>
                <ArrowRightIcon :size="17" />
              </template>
            </button>
          </AnimateIcon>
        </form>

        <div class="mt-3 pt-3 border-top text-center">
          <button
            type="button"
            class="btn btn-sm btn-link text-secondary text-decoration-none d-inline-flex align-items-center gap-1"
            @click="cerrarSesion"
          >
            <LogOutIcon :size="14" />
            <span>Cerrar sesión y volver al inicio de sesión</span>
          </button>
        </div>
      </div>
    </div>
  </main>
</template>
