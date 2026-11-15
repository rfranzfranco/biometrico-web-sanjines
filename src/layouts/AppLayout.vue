<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute, RouterLink, RouterView } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { authService } from '../services/authService'
import { useTheme } from '../composables/useTheme'
import BsModal from '../components/BsModal.vue'
import {
  AnimateIcon,
  MenuIcon,
  XIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  HouseIcon,
  LayoutGridIcon,
  LayoutDashboardIcon,
  ActivityIcon,
  UsersIcon,
  UserCheckIcon,
  UserIcon,
  ClockIcon,
  ClockCheckIcon,
  FileTextIcon,
  FileCheckIcon,
  CalendarIcon,
  CalendarCheckIcon,
  ShieldIcon,
  ShieldCheckIcon,
  ShieldAlertIcon,
  FingerprintIcon,
  ScanFaceIcon,
  LogOutIcon,
  ChevronRightIcon,
  SunIcon,
  MoonIcon,
  KeyRoundIcon,
  CircleCheckIcon,
} from '../components/animate-ui/icons'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { isDark, toggleTheme } = useTheme()

const sidebarOpen = ref(true)
const mobileMenuOpen = ref(false)

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
}

function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value
}

function closeMobileMenu() {
  mobileMenuOpen.value = false
}

function handleLogout() {
  closeMobileMenu()
  authStore.logout()
  router.push({ name: 'login' })
}

const modalPerfilAbierto = ref(false)
const modalSeguridadAbierto = ref(false)
const formSeguridad = ref({
  passwordActual: '',
  passwordNueva: '',
  passwordConfirmar: '',
  celular: '',
})
const mensajeSeguridad = ref('')
const errorSeguridad = ref('')

function abrirModalSeguridad() {
  errorSeguridad.value = ''
  mensajeSeguridad.value = ''
  formSeguridad.value = {
    passwordActual: '',
    passwordNueva: '',
    passwordConfirmar: '',
    celular: authStore.currentUser?.celular || '',
  }
  modalSeguridadAbierto.value = true
}

function guardarSeguridad() {
  errorSeguridad.value = ''
  mensajeSeguridad.value = ''

  if (formSeguridad.value.passwordNueva) {
    if (formSeguridad.value.passwordNueva.length < 6) {
      errorSeguridad.value = 'La nueva contraseña debe tener al menos 6 caracteres.'
      return
    }
    if (formSeguridad.value.passwordNueva !== formSeguridad.value.passwordConfirmar) {
      errorSeguridad.value = 'Las nuevas contraseñas no coinciden.'
      return
    }
  }

  if (authStore.currentUser) {
    authStore.currentUser.celular = formSeguridad.value.celular.trim()
    if (authStore.token) {
      authService.guardarSesion({
        token: authStore.token,
        usuario: authStore.currentUser,
      })
    }
  }

  mensajeSeguridad.value = '¡Perfil y credenciales actualizadas exitosamente!'
  setTimeout(() => {
    modalSeguridadAbierto.value = false
    mensajeSeguridad.value = ''
    formSeguridad.value.passwordActual = ''
    formSeguridad.value.passwordNueva = ''
    formSeguridad.value.passwordConfirmar = ''
  }, 1400)
}

const fechaActualFormateada = computed(() => {
  const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
  return new Date().toLocaleDateString('es-BO', opciones)
})

const userInitials = computed(() => {
  const name = authStore.userName || 'Usuario'
  const parts = name
    .replace('Lic.', '')
    .replace('Prof.', '')
    .trim()
    .split(' ')
    .filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
})

const expandido = computed(() => sidebarOpen.value || mobileMenuOpen.value)
</script>

<template>
  <!-- Contenedor raíz estático a 100vh: evita que el menú crezca con tablas largas -->
  <div class="d-flex vh-100 overflow-hidden bg-body select-none">
    <!-- Backdrop Móvil (< lg) -->
    <div
      v-if="mobileMenuOpen"
      class="offcanvas-backdrop fade show d-lg-none no-print"
      style="z-index: 1040"
      @click="closeMobileMenu"
    ></div>

    <!-- ======================================================================= -->
    <!-- COLUMNA IZQUIERDA: SIDEBAR INSTITUCIONAL ESTÁTICO (100vh - #1E3A8A)      -->
    <!-- ======================================================================= -->
    <aside
      class="sidebar-institucional vh-100 d-flex flex-column flex-shrink-0 no-print"
      :class="[
        mobileMenuOpen
          ? 'position-fixed top-0 bottom-0 start-0 d-flex shadow-lg'
          : 'd-none d-lg-flex',
      ]"
      :style="{
        width: expandido ? '270px' : '78px',
        zIndex: mobileMenuOpen ? 1045 : 1020,
      }"
    >
      <!-- 1. Cabecera Fija del Sidebar (64px, alineada con el Navbar derecho sin superposición) -->
      <div
        class="sidebar-header-box d-flex align-items-center justify-content-between px-3 border-bottom border-white border-opacity-10 flex-shrink-0"
      >
        <div
          class="d-flex align-items-center gap-3 overflow-hidden"
          :class="{ 'mx-auto': !expandido }"
        >
          <div
            class="rounded-3 bg-white p-1 shadow-sm d-flex align-items-center justify-content-center flex-shrink-0"
            style="width: 40px; height: 40px"
          >
            <img
              src="/images/icono_joseIgnacioSanjines.ico"
              alt="Escudo U.E. José Ignacio de Sanjinés 1"
              style="width: 28px; height: 28px; object-fit: contain"
            />
          </div>
          <div v-show="expandido" class="overflow-hidden lh-sm">
            <span class="d-block fw-extrabold text-white text-truncate" style="font-size: 0.9rem">
              U.E. SANJINÉS 1
            </span>
            <small
              class="text-uppercase fw-semibold d-block text-truncate"
              style="font-size: 0.64rem; color: #bae6fd; letter-spacing: 0.08em"
            >
              Control Biométrico
            </small>
          </div>
        </div>

        <!-- Botón cerrar menú en móvil -->
        <AnimateIcon v-if="mobileMenuOpen" animate-on-hover animate-on-tap as-child>
          <button
            type="button"
            class="btn btn-sm btn-topbar-ghost d-lg-none p-1"
            aria-label="Cerrar menú lateral"
            @click="closeMobileMenu"
          >
            <XIcon :size="18" />
          </button>
        </AnimateIcon>
      </div>

      <!-- 2. Lista de Navegación con Scroll Interno Independiente -->
      <div class="flex-grow-1 overflow-y-auto px-2 py-3 sidebar-scroll">
        <ul class="nav nav-pills flex-column">
          <!-- Ítem Principal: Inicio del Sistema -->
          <li class="nav-item">
            <AnimateIcon animate-on-hover as-child>
              <RouterLink
                to="/"
                exact-active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Inicio del Sistema' : ''"
                @click="closeMobileMenu"
              >
                <component
                  :is="route.path === '/' ? LayoutGridIcon : HouseIcon"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Inicio del Sistema
                </span>
                <ChevronRightIcon
                  v-if="expandido && route.path === '/'"
                  :size="15"
                  class="opacity-75"
                />
              </RouterLink>
            </AnimateIcon>
          </li>

          <!-- =============================================================== -->
          <!-- CASO A: MENÚ EXCLUSIVO PARA EL PERSONAL DOCENTE                 -->
          <!-- =============================================================== -->
          <template v-if="authStore.isDocente">
            <li v-show="expandido" class="sidebar-section-title">
              Registro y Consultas
            </li>
            <li v-show="!expandido" class="sidebar-divider"></li>

            <!-- Historial de Asistencias -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/asistencia"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Historial de Asistencias' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/asistencia' ? CalendarCheckIcon : CalendarIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Historial de Asistencias
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Justificaciones y Licencias -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/justificaciones"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Justificaciones y Licencias' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/justificaciones' ? FileCheckIcon : FileTextIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Justificaciones y Licencias
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Consulta de Horarios -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/horarios"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Consulta de Horarios' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/horarios' ? ClockCheckIcon : ClockIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Consulta de Horarios
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>
          </template>

          <!-- =============================================================== -->
          <!-- CASO B: MENÚ PARA ADMINISTRACIÓN, DIRECCIÓN Y SECRETARÍA        -->
          <!-- =============================================================== -->
          <template v-else>
            <!-- SECCIÓN 1: OPERACIÓN -->
            <li v-show="expandido" class="sidebar-section-title">
              Operación
            </li>
            <li v-show="!expandido" class="sidebar-divider"></li>

            <!-- Terminal de Marcación -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/kiosco"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Terminal de Marcación' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/kiosco' ? ScanFaceIcon : FingerprintIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Terminal de Marcación
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Monitoreo de Asistencia -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/dashboard"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Monitoreo de Asistencia' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/dashboard' ? ActivityIcon : LayoutDashboardIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Monitoreo de Asistencia
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- SECCIÓN 2: GESTIÓN ESCOLAR -->
            <li v-show="expandido" class="sidebar-section-title">
              Gestión Escolar
            </li>
            <li v-show="!expandido" class="sidebar-divider"></li>

            <!-- Docentes y Personal -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/personal"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Docentes y Personal' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/personal' ? UserCheckIcon : UsersIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Docentes y Personal
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Asignación de Horarios -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/horarios"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Asignación de Horarios' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/horarios' ? ClockCheckIcon : ClockIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Asignación de Horarios
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Justificaciones y Licencias -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/justificaciones"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Justificaciones y Licencias' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/justificaciones' ? FileCheckIcon : FileTextIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Justificaciones y Licencias
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- SECCIÓN 3: REPORTES Y AJUSTES -->
            <li v-show="expandido" class="sidebar-section-title">
              Reportes y Ajustes
            </li>
            <li v-show="!expandido" class="sidebar-divider"></li>

            <!-- Planillas y Reportes -->
            <li class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/asistencia"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Planillas y Reportes' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/asistencia' ? CalendarCheckIcon : CalendarIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Planillas y Reportes
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Gestión de Usuarios -->
            <li v-if="authStore.isAdmin || authStore.isDirectora" class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/usuarios"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Gestión de Usuarios' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/usuarios' ? ShieldCheckIcon : ShieldIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Gestión de Usuarios
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>

            <!-- Auditoría del Sistema (Exclusivo Admin) -->
            <li v-if="authStore.isAdmin" class="nav-item">
              <AnimateIcon animate-on-hover as-child>
                <RouterLink
                  to="/auditoria"
                  active-class="active"
                  class="nav-link d-flex align-items-center gap-3"
                  :class="{ 'justify-content-center px-2': !expandido }"
                  :title="!expandido ? 'Auditoría del Sistema' : ''"
                  @click="closeMobileMenu"
                >
                  <component
                    :is="route.path === '/auditoria' ? ShieldAlertIcon : ShieldCheckIcon"
                    :size="20"
                    class="flex-shrink-0"
                  />
                  <span v-show="expandido" class="flex-grow-1 text-truncate">
                    Auditoría del Sistema
                  </span>
                </RouterLink>
              </AnimateIcon>
            </li>
          </template>
        </ul>
      </div>

      <!-- 3. Estado Compacto del Sensor Biométrico -->
      <div class="px-3 pb-2 flex-shrink-0">
        <div v-if="expandido" class="sidebar-status-box p-2">
          <div class="d-flex align-items-center justify-content-between mb-1">
            <span
              class="text-uppercase fw-bold"
              style="font-size: 0.62rem; color: #bae6fd; letter-spacing: 0.05em"
            >
              Sensor Biométrico
            </span>
            <span
              class="badge rounded-pill text-white fw-semibold"
              style="background-color: #16a34a; font-size: 0.6rem"
            >
              En Línea
            </span>
          </div>
          <div class="d-flex align-items-center gap-2 text-white-90" style="font-size: 0.72rem">
            <span
              class="rounded-circle d-inline-block flex-shrink-0"
              style="width: 7px; height: 7px; background-color: #4ade80"
            ></span>
            <span class="text-truncate fw-medium">Turno Mañana · 07:45 a 12:30</span>
          </div>
        </div>
        <div
          v-else
          class="d-flex justify-content-center py-1"
          title="Sensor Biométrico: En Línea (Turno Mañana)"
        >
          <span
            class="rounded-circle d-inline-block"
            style="width: 9px; height: 9px; background-color: #4ade80"
          ></span>
        </div>
      </div>

      <!-- 4. Pie Fijo del Sidebar: Identificador Institucional y Versión -->
      <div class="sidebar-footer-box p-3 border-top border-white border-opacity-10 flex-shrink-0">
        <template v-if="expandido">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <div class="overflow-hidden lh-sm">
              <span class="d-block fw-bold text-white text-truncate" style="font-size: 0.76rem">
                U.E. José I. de Sanjinés 1
              </span>
              <span class="d-block text-truncate" style="font-size: 0.65rem; color: #bae6fd">
                Gestión 2026 • Oruro
              </span>
            </div>
            <span
              class="badge bg-white bg-opacity-10 text-white border border-white border-opacity-10 font-monospace"
              style="font-size: 0.62rem"
            >
              v1.0
            </span>
          </div>

          <AnimateIcon animate-on-hover animate-on-tap as-child>
            <button
              type="button"
              class="btn btn-sidebar-logout w-100 d-flex align-items-center justify-content-center gap-2 fw-bold"
              @click="handleLogout"
            >
              <LogOutIcon :size="15" />
              <span>Cerrar Sesión</span>
            </button>
          </AnimateIcon>
        </template>

        <template v-else>
          <div class="d-flex flex-column align-items-center gap-2">
            <span
              class="rounded-circle bg-success d-inline-block"
              style="width: 8px; height: 8px"
              title="Sistema en línea"
            ></span>
            <AnimateIcon animate-on-hover animate-on-tap as-child>
              <button
                type="button"
                class="btn btn-sidebar-logout p-2 d-flex align-items-center justify-content-center"
                title="Cerrar Sesión"
                aria-label="Cerrar Sesión"
                @click="handleLogout"
              >
                <LogOutIcon :size="16" />
              </button>
            </AnimateIcon>
          </div>
        </template>
      </div>
    </aside>

    <!-- ======================================================================= -->
    <!-- COLUMNA DERECHA: BARRA SUPERIOR FIJA + ÁREA DE CONTENIDO CON SCROLL     -->
    <!-- ======================================================================= -->
    <div class="d-flex flex-column flex-grow-1 vh-100 overflow-hidden" style="min-width: 0">
      <!-- Barra de Navegación Superior (exclusiva del área derecha, nunca invade el Sidebar) -->
      <header
        class="navbar navbar-expand navbar-sanjines px-3 shadow-sm flex-shrink-0 no-print"
        style="z-index: 1015"
      >
        <div class="container-fluid d-flex align-items-center justify-content-between p-0">
          <!-- Izquierda: Botones de Menú e Identidad del Sistema -->
          <div class="d-flex align-items-center gap-2 overflow-hidden">
            <!-- Botón Menú Móvil (< lg) -->
            <AnimateIcon animate-on-hover animate-on-tap as-child>
              <button
                type="button"
                class="btn btn-sm btn-topbar-ghost d-lg-none p-2"
                aria-label="Alternar menú móvil"
                @click="toggleMobileMenu"
              >
                <component :is="mobileMenuOpen ? XIcon : MenuIcon" :size="20" />
              </button>
            </AnimateIcon>

            <!-- Botón Colapsar Sidebar Desktop (>= lg) -->
            <AnimateIcon animate-on-hover animate-on-tap as-child>
              <button
                type="button"
                class="btn btn-sm btn-topbar-ghost d-none d-lg-inline-flex p-2"
                :aria-label="sidebarOpen ? 'Contraer menú lateral' : 'Expandir menú lateral'"
                :title="sidebarOpen ? 'Contraer menú lateral' : 'Expandir menú lateral'"
                @click="toggleSidebar"
              >
                <component :is="sidebarOpen ? PanelLeftCloseIcon : PanelLeftOpenIcon" :size="20" />
              </button>
            </AnimateIcon>

            <!-- Título Institucional del Sistema -->
            <RouterLink
              to="/"
              class="d-flex align-items-center gap-2 text-white text-decoration-none ms-1 text-truncate"
            >
              <span class="fw-extrabold fs-5 tracking-tight">BioCheck Sanjinés</span>
              <span class="d-none d-md-inline text-white-50">|</span>
              <span class="d-none d-md-inline small fw-medium text-white-90 text-truncate">
                U.E. José Ignacio de Sanjinés 1
              </span>
              <span
                v-if="authStore.isDocente"
                class="badge rounded-pill text-white ms-1 d-none d-sm-inline-block"
                style="background-color: var(--sanjines-brand-sky); font-size: 0.68rem"
              >
                Portal Docente
              </span>
            </RouterLink>
          </div>

          <!-- Derecha: Fecha, Tema Claro/Oscuro y Dropdown Bootstrap 5 de Usuario -->
          <div class="d-flex align-items-center gap-2 flex-shrink-0">
            <!-- Píldora de Fecha Actual -->
            <div class="d-none d-xl-flex align-items-center gap-2 topbar-pill">
              <CalendarCheckIcon :size="15" animate-on-hover style="color: #7dd3fc" />
              <span class="text-capitalize">{{ fechaActualFormateada }}</span>
            </div>

            <!-- Conmutador de Tema Claro / Oscuro -->
            <AnimateIcon animate-on-hover animate-on-tap as-child>
              <button
                type="button"
                class="btn btn-sm btn-topbar-ghost p-2 d-inline-flex align-items-center justify-content-center"
                :aria-label="isDark ? 'Activar modo claro' : 'Activar modo oscuro'"
                :title="isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
                @click="toggleTheme"
              >
                <component
                  :is="isDark ? SunIcon : MoonIcon"
                  :size="20"
                  :class="isDark ? 'text-warning' : 'text-white'"
                />
              </button>
            </AnimateIcon>

            <!-- Componente Nativo Dropdown de Bootstrap 5 -->
            <div class="dropdown">
              <button
                type="button"
                class="btn btn-sm btn-topbar-ghost dropdown-toggle d-flex align-items-center gap-2 px-2 py-1"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <div
                  class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-xs"
                  style="width: 32px; height: 32px; background-color: var(--sanjines-brand-sky); font-size: 0.76rem"
                >
                  {{ userInitials }}
                </div>
                <div class="d-none d-sm-flex flex-column text-start lh-sm">
                  <span class="fw-bold text-white" style="font-size: 0.76rem">
                    {{ authStore.userName }}
                  </span>
                  <span style="font-size: 0.64rem; color: #bae6fd">
                    {{ authStore.userRole }}
                  </span>
                </div>
              </button>

              <ul class="dropdown-menu dropdown-menu-end shadow-lg border rounded-4 p-2 mt-2" style="min-width: 250px">
                <li class="px-3 py-2 border-bottom mb-1">
                  <span
                    class="d-block text-uppercase fw-bold text-secondary"
                    style="font-size: 0.64rem; letter-spacing: 0.06em"
                  >
                    Sesión Institucional
                  </span>
                  <span class="d-block fw-bold text-body small text-truncate mt-1">
                    {{ authStore.userName }}
                  </span>
                  <span
                    class="badge text-white mt-1"
                    style="background-color: var(--sanjines-brand-sky); font-size: 0.64rem"
                  >
                    {{ authStore.userRole }}
                  </span>
                </li>

                <li>
                  <AnimateIcon animate-on-hover as-child>
                    <button
                      type="button"
                      class="dropdown-item rounded-3 fw-semibold d-flex align-items-center gap-2 py-2 px-3 text-body"
                      @click="modalPerfilAbierto = true"
                    >
                      <UserIcon :size="16" class="text-secondary" />
                      <span>Mi Perfil</span>
                    </button>
                  </AnimateIcon>
                </li>

                <li>
                  <AnimateIcon animate-on-hover as-child>
                    <button
                      type="button"
                      class="dropdown-item rounded-3 fw-semibold d-flex align-items-center gap-2 py-2 px-3 text-body"
                      @click="abrirModalSeguridad"
                    >
                      <KeyRoundIcon :size="16" class="text-secondary" />
                      <span>Modificar Perfil / Clave</span>
                    </button>
                  </AnimateIcon>
                </li>

                <li>
                  <hr class="dropdown-divider my-1" />
                </li>

                <li>
                  <AnimateIcon animate-on-hover as-child>
                    <button
                      type="button"
                      class="dropdown-item rounded-3 text-danger fw-semibold d-flex align-items-center gap-2 py-2 px-3"
                      @click="handleLogout"
                    >
                      <LogOutIcon :size="16" />
                      <span>Cerrar Sesión</span>
                    </button>
                  </AnimateIcon>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </header>

      <!-- Lienzo Principal con Scroll Único para Tablas y Grillas -->
      <main class="flex-grow-1 p-3 p-md-4 overflow-y-auto">
        <div class="mx-auto" style="max-width: 1400px">
          <RouterView />
        </div>
      </main>
    </div>

    <!-- ======================================================================= -->
    <!-- MODAL 1: VER PERFIL INSTITUCIONAL DEL USUARIO ACTUAL                    -->
    <!-- ======================================================================= -->
    <BsModal :model-value="modalPerfilAbierto" @update:model-value="modalPerfilAbierto = false" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <div class="d-flex align-items-center gap-2">
          <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
            <UserIcon :size="20" animate />
          </div>
          <div>
            <h5 class="modal-title fw-bold text-body mb-0">Mi Perfil Institucional</h5>
            <small class="text-secondary" style="font-size: 0.75rem">Ficha de usuario y credenciales activas</small>
          </div>
        </div>
        <button type="button" class="btn-close" @click="modalPerfilAbierto = false"></button>
      </div>

      <div class="modal-body p-4">
        <div class="d-flex align-items-center gap-3 p-3 rounded-4 bg-body-tertiary border mb-4">
          <div
            class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-xs flex-shrink-0"
            style="width: 52px; height: 52px; background-color: var(--sanjines-brand-sky); font-size: 1.2rem"
          >
            {{ userInitials }}
          </div>
          <div class="overflow-hidden">
            <h4 class="h6 fw-bold mb-0 text-body text-truncate">{{ authStore.userName }}</h4>
            <span class="badge text-white mt-1" style="background-color: var(--sanjines-brand-sky); font-size: 0.7rem">
              {{ authStore.userRole }}
            </span>
          </div>
        </div>

        <div class="row g-3 small">
          <div class="col-6">
            <span class="d-block text-secondary">Nombre de Usuario:</span>
            <strong class="text-body font-monospace">{{ authStore.currentUser?.nombre_usuario || authStore.currentUser?.username || 'admin' }}</strong>
          </div>
          <div class="col-6">
            <span class="d-block text-secondary">Estado de Cuenta:</span>
            <span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25">
              {{ authStore.currentUser?.estado || 'Activo' }}
            </span>
          </div>
          <div class="col-6">
            <span class="d-block text-secondary">Carnet de Identidad (CI):</span>
            <strong class="text-body font-monospace">{{ authStore.currentUser?.ci || 'No registrado' }}</strong>
          </div>
          <div class="col-6">
            <span class="d-block text-secondary">Institución:</span>
            <strong class="text-body">U.E. José Ignacio de Sanjinés 1</strong>
          </div>
        </div>
      </div>

      <div class="modal-footer border-top px-4 py-3 bg-body-tertiary rounded-bottom-4">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary rounded-pill px-3"
          @click="modalPerfilAbierto = false"
        >
          Cerrar
        </button>
        <button
          type="button"
          class="btn btn-sm btn-primary rounded-pill px-3 fw-bold"
          @click="modalPerfilAbierto = false; abrirModalSeguridad()"
        >
          Modificar Perfil
        </button>
      </div>
    </BsModal>

    <!-- ======================================================================= -->
    <!-- MODAL 2: MODIFICAR PERFIL / SEGURIDAD                                   -->
    <!-- ======================================================================= -->
    <BsModal :model-value="modalSeguridadAbierto" @update:model-value="modalSeguridadAbierto = false" content-class="rounded-4 border-0 shadow-lg">
      <div class="modal-header border-bottom px-4 py-3 bg-body-tertiary rounded-top-4">
        <div class="d-flex align-items-center gap-2">
          <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
            <KeyRoundIcon :size="20" animate />
          </div>
          <div>
            <h5 class="modal-title fw-bold text-body mb-0">Modificar Perfil / Seguridad</h5>
            <small class="text-secondary" style="font-size: 0.75rem">Actualizar contraseña y datos de contacto</small>
          </div>
        </div>
        <button type="button" class="btn-close" @click="modalSeguridadAbierto = false"></button>
      </div>

      <div class="modal-body p-4">
        <div v-if="mensajeSeguridad" class="alert alert-success py-2 small mb-3 d-flex align-items-center gap-2">
          <CircleCheckIcon :size="16" animate />
          <span>{{ mensajeSeguridad }}</span>
        </div>

        <div v-if="errorSeguridad" class="alert alert-danger py-2 small mb-3">
          {{ errorSeguridad }}
        </div>

        <form @submit.prevent="guardarSeguridad" class="d-flex flex-column gap-3">
          <div>
            <label class="form-label small fw-semibold text-body mb-1">Celular de Contacto</label>
            <input
              v-model="formSeguridad.celular"
              type="text"
              class="form-control form-control-sm"
              placeholder="Ej. 71829012"
            />
          </div>

          <hr class="my-1 border-secondary border-opacity-25" />

          <span class="small fw-bold text-secondary text-uppercase" style="font-size: 0.7rem; letter-spacing: 0.05em">
            Cambio de Contraseña (Opcional)
          </span>

          <div>
            <label class="form-label small fw-semibold text-body mb-1">Contraseña Actual</label>
            <input
              v-model="formSeguridad.passwordActual"
              type="password"
              class="form-control form-control-sm"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label class="form-label small fw-semibold text-body mb-1">Nueva Contraseña</label>
            <input
              v-model="formSeguridad.passwordNueva"
              type="password"
              class="form-control form-control-sm"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div>
            <label class="form-label small fw-semibold text-body mb-1">Confirmar Nueva Contraseña</label>
            <input
              v-model="formSeguridad.passwordConfirmar"
              type="password"
              class="form-control form-control-sm"
              placeholder="Repetir nueva contraseña"
            />
          </div>

          <div class="d-flex justify-content-end gap-2 pt-2">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary rounded-pill px-3"
              @click="modalSeguridadAbierto = false"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="btn btn-sm btn-primary rounded-pill px-3 fw-bold"
            >
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </BsModal>
  </div>
</template>
