<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute, RouterLink, RouterView } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useTheme } from '../composables/useTheme'
import { MorphIcon } from 'morphicons/vue'
import {
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  House,
  LayoutGrid,
  LayoutDashboard,
  Activity,
  Users,
  UserCheck,
  Clock,
  ClockCheck,
  FileText,
  FileCheck,
  Calendar,
  CalendarCheck,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  ScanFace,
  LogOut,
  ChevronRight,
  Sun,
  Moon,
} from 'lucide'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { isDark, toggleTheme } = useTheme()

const sidebarOpen = ref(true)
const mobileMenuOpen = ref(false)
const hoveredLink = ref(null)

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
        <button
          v-if="mobileMenuOpen"
          type="button"
          class="btn btn-sm btn-topbar-ghost d-lg-none p-1"
          aria-label="Cerrar menú lateral"
          @click="closeMobileMenu"
        >
          <MorphIcon :icon="X" :size="18" />
        </button>
      </div>

      <!-- 2. Lista de Navegación con Scroll Interno Independiente -->
      <div class="flex-grow-1 overflow-y-auto px-2 py-3 sidebar-scroll">
        <ul class="nav nav-pills flex-column">
          <!-- Ítem Principal: Inicio del Sistema -->
          <li class="nav-item">
            <RouterLink
              to="/"
              exact-active-class="active"
              class="nav-link d-flex align-items-center gap-3"
              :class="{ 'justify-content-center px-2': !expandido }"
              :title="!expandido ? 'Inicio del Sistema' : ''"
              @click="closeMobileMenu"
              @mouseenter="hoveredLink = 'inicio'"
              @mouseleave="hoveredLink = null"
            >
              <MorphIcon
                :icon="route.path === '/' || hoveredLink === 'inicio' ? LayoutGrid : House"
                :size="20"
                class="flex-shrink-0"
              />
              <span v-show="expandido" class="flex-grow-1 text-truncate">
                Inicio del Sistema
              </span>
              <MorphIcon
                v-if="expandido && route.path === '/'"
                :icon="ChevronRight"
                :size="15"
                class="opacity-75"
              />
            </RouterLink>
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
              <RouterLink
                to="/asistencia"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Historial de Asistencias' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'asistencia'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/asistencia' || hoveredLink === 'asistencia' ? CalendarCheck : Calendar"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Historial de Asistencias
                </span>
              </RouterLink>
            </li>

            <!-- Justificaciones y Licencias -->
            <li class="nav-item">
              <RouterLink
                to="/justificaciones"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Justificaciones y Licencias' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'justificaciones'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/justificaciones' || hoveredLink === 'justificaciones' ? FileCheck : FileText"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Justificaciones y Licencias
                </span>
              </RouterLink>
            </li>

            <!-- Consulta de Horarios -->
            <li class="nav-item">
              <RouterLink
                to="/horarios"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Consulta de Horarios' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'horarios'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/horarios' || hoveredLink === 'horarios' ? ClockCheck : Clock"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Consulta de Horarios
                </span>
              </RouterLink>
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
              <RouterLink
                to="/kiosco"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Terminal de Marcación' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'kiosco'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/kiosco' || hoveredLink === 'kiosco' ? ScanFace : Fingerprint"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Terminal de Marcación
                </span>
              </RouterLink>
            </li>

            <!-- Monitoreo de Asistencia -->
            <li class="nav-item">
              <RouterLink
                to="/dashboard"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Monitoreo de Asistencia' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'dashboard'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/dashboard' || hoveredLink === 'dashboard' ? Activity : LayoutDashboard"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Monitoreo de Asistencia
                </span>
              </RouterLink>
            </li>

            <!-- SECCIÓN 2: GESTIÓN ESCOLAR -->
            <li v-show="expandido" class="sidebar-section-title">
              Gestión Escolar
            </li>
            <li v-show="!expandido" class="sidebar-divider"></li>

            <!-- Docentes y Personal -->
            <li class="nav-item">
              <RouterLink
                to="/personal"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Docentes y Personal' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'personal'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/personal' || hoveredLink === 'personal' ? UserCheck : Users"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Docentes y Personal
                </span>
              </RouterLink>
            </li>

            <!-- Asignación de Horarios -->
            <li class="nav-item">
              <RouterLink
                to="/horarios"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Asignación de Horarios' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'horarios'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/horarios' || hoveredLink === 'horarios' ? ClockCheck : Clock"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Asignación de Horarios
                </span>
              </RouterLink>
            </li>

            <!-- Justificaciones y Licencias -->
            <li class="nav-item">
              <RouterLink
                to="/justificaciones"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Justificaciones y Licencias' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'justificaciones'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/justificaciones' || hoveredLink === 'justificaciones' ? FileCheck : FileText"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Justificaciones y Licencias
                </span>
              </RouterLink>
            </li>

            <!-- SECCIÓN 3: REPORTES Y AJUSTES -->
            <li v-show="expandido" class="sidebar-section-title">
              Reportes y Ajustes
            </li>
            <li v-show="!expandido" class="sidebar-divider"></li>

            <!-- Planillas y Reportes -->
            <li class="nav-item">
              <RouterLink
                to="/asistencia"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Planillas y Reportes' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'asistencia'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/asistencia' || hoveredLink === 'asistencia' ? CalendarCheck : Calendar"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Planillas y Reportes
                </span>
              </RouterLink>
            </li>

            <!-- Gestión de Usuarios -->
            <li v-if="authStore.isAdmin || authStore.isDirectora" class="nav-item">
              <RouterLink
                to="/usuarios"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Gestión de Usuarios' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'usuarios'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/usuarios' || hoveredLink === 'usuarios' ? ShieldCheck : Shield"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Gestión de Usuarios
                </span>
              </RouterLink>
            </li>

            <!-- Auditoría del Sistema (Exclusivo Admin) -->
            <li v-if="authStore.isAdmin" class="nav-item">
              <RouterLink
                to="/auditoria"
                active-class="active"
                class="nav-link d-flex align-items-center gap-3"
                :class="{ 'justify-content-center px-2': !expandido }"
                :title="!expandido ? 'Auditoría del Sistema' : ''"
                @click="closeMobileMenu"
                @mouseenter="hoveredLink = 'auditoria'"
                @mouseleave="hoveredLink = null"
              >
                <MorphIcon
                  :icon="route.path === '/auditoria' || hoveredLink === 'auditoria' ? ShieldAlert : ShieldCheck"
                  :size="20"
                  class="flex-shrink-0"
                />
                <span v-show="expandido" class="flex-grow-1 text-truncate">
                  Auditoría del Sistema
                </span>
              </RouterLink>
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

      <!-- 4. Pie Fijo del Sidebar: Perfil Activo + Botón Permanente Cerrar Sesión -->
      <div class="sidebar-footer-box p-3 border-top border-white border-opacity-10 flex-shrink-0">
        <template v-if="expandido">
          <div class="d-flex align-items-center gap-2 mb-2">
            <div
              class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
              style="width: 34px; height: 34px; background-color: var(--sanjines-brand-sky); font-size: 0.76rem"
            >
              {{ userInitials }}
            </div>
            <div class="overflow-hidden lh-sm">
              <span class="d-block fw-bold text-white text-truncate" style="font-size: 0.78rem">
                {{ authStore.userName }}
              </span>
              <span class="d-block text-truncate" style="font-size: 0.66rem; color: #bae6fd">
                {{ authStore.userRole }}
              </span>
            </div>
          </div>

          <button
            type="button"
            class="btn btn-sidebar-logout w-100 d-flex align-items-center justify-content-center gap-2 fw-bold"
            @click="handleLogout"
          >
            <MorphIcon :icon="LogOut" :size="16" />
            <span>Cerrar Sesión</span>
          </button>
        </template>

        <template v-else>
          <div class="d-flex flex-column align-items-center gap-2">
            <div
              class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
              style="width: 34px; height: 34px; background-color: var(--sanjines-brand-sky); font-size: 0.74rem"
              :title="`${authStore.userName} (${authStore.userRole})`"
            >
              {{ userInitials }}
            </div>
            <button
              type="button"
              class="btn btn-sidebar-logout p-2 d-flex align-items-center justify-content-center"
              title="Cerrar Sesión"
              aria-label="Cerrar Sesión"
              @click="handleLogout"
            >
              <MorphIcon :icon="LogOut" :size="16" />
            </button>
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
            <button
              type="button"
              class="btn btn-sm btn-topbar-ghost d-lg-none p-2"
              aria-label="Alternar menú móvil"
              @click="toggleMobileMenu"
            >
              <MorphIcon :icon="mobileMenuOpen ? X : Menu" :size="20" />
            </button>

            <!-- Botón Colapsar Sidebar Desktop (>= lg) -->
            <button
              type="button"
              class="btn btn-sm btn-topbar-ghost d-none d-lg-inline-flex p-2"
              :aria-label="sidebarOpen ? 'Contraer menú lateral' : 'Expandir menú lateral'"
              :title="sidebarOpen ? 'Contraer menú lateral' : 'Expandir menú lateral'"
              @click="toggleSidebar"
            >
              <MorphIcon :icon="sidebarOpen ? PanelLeftClose : PanelLeftOpen" :size="20" />
            </button>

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
              <MorphIcon :icon="CalendarCheck" :size="15" style="color: #7dd3fc" />
              <span class="text-capitalize">{{ fechaActualFormateada }}</span>
            </div>

            <!-- Conmutador de Tema Claro / Oscuro -->
            <button
              type="button"
              class="btn btn-sm btn-topbar-ghost p-2 d-inline-flex align-items-center justify-content-center"
              :aria-label="isDark ? 'Activar modo claro' : 'Activar modo oscuro'"
              :title="isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              @click="toggleTheme"
            >
              <MorphIcon
                :icon="isDark ? Sun : Moon"
                :size="20"
                :class="isDark ? 'text-warning' : 'text-white'"
              />
            </button>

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

              <ul class="dropdown-menu dropdown-menu-end shadow-lg border rounded-4 p-2 mt-2" style="min-width: 230px">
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
                  <button
                    type="button"
                    class="dropdown-item rounded-3 text-danger fw-semibold d-flex align-items-center gap-2 py-2 px-3"
                    @click="handleLogout"
                  >
                    <MorphIcon :icon="LogOut" :size="16" />
                    <span>Cerrar Sesión</span>
                  </button>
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
  </div>
</template>
