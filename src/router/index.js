import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/',
    component: () => import('../layouts/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'inicio',
        component: () => import('../views/InicioView.vue'),
        meta: { title: 'Inicio Institucional' },
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/MonitoreoView.vue'),
        meta: {
          title: 'Monitoreo de Asistencia en Vivo',
          description: 'Tablero de marcaciones y puntualidad del turno activo.',
        },
      },
      {
        path: 'personal',
        name: 'personal',
        component: () => import('../views/PersonalView.vue'),
        meta: {
          title: 'Gestión de Docentes y Personal',
          description: 'Nómina oficial y enrolamiento biométrico de 10 dedos.',
        },
      },
      {
        path: 'horarios',
        name: 'horarios',
        component: () => import('../views/HorariosView.vue'),
        meta: {
          title: 'Asignación de Horarios y Turnos',
          description: 'Matriz pedagógica de períodos escolares y tolerancia.',
        },
      },
      {
        path: 'justificaciones',
        name: 'justificaciones',
        component: () => import('../views/JustificacionesView.vue'),
        meta: {
          title: 'Justificaciones y Licencias',
          description: 'Trámite y dictamen de licencias con respaldo digitalizado.',
        },
      },
      {
        path: 'asistencia',
        name: 'asistencia',
        component: () => import('../views/ReportesView.vue'),
        meta: {
          title: 'Planillas y Reportes de Asistencia',
          description: 'Consolidación mensual ministerial DDE Oruro y exportación CSV.',
        },
      },
      {
        path: 'usuarios',
        name: 'usuarios',
        component: () => import('../views/UsuariosView.vue'),
        meta: {
          title: 'Gestión de Usuarios y Roles',
          description: 'Cuentas institucionales, roles de seguridad y resguardo.',
        },
      },
      {
        path: 'auditoria',
        name: 'auditoria',
        component: () => import('../views/AuditoriaView.vue'),
        meta: {
          title: 'Auditoría de Seguridad del Sistema',
          description: 'Bitácora inmutable de transacciones y severidad.',
        },
      },
      {
        path: 'kiosco',
        name: 'kiosco',
        component: () => import('../views/TerminalMarcacionView.vue'),
        meta: {
          title: 'Terminal de Marcación Biométrica',
          description: 'Estación interactiva dactilar con confirmación sonora.',
        },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// Control de Acceso y Protección de Rutas (Guards RBAC)
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  if (!authStore.isAuthenticated) {
    authStore.checkAuth()
  }

  const requiereAutenticacion = to.matched.some((record) => record.meta?.requiresAuth)
  const esSoloInvitados = to.matched.some((record) => record.meta?.guestOnly)

  if (requiereAutenticacion && !authStore.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
    return
  }

  if (esSoloInvitados && authStore.isAuthenticated) {
    next({ name: 'inicio' })
    return
  }

  // Restricciones RBAC institucionales:
  // 1. Docentes no acceden a Kiosco (físico en secretaría)
  if (to.name === 'kiosco' && authStore.isDocente) {
    next({ name: 'inicio' })
    return
  }

  // 2. Docentes no acceden a nómina administrativa ni gestión de usuarios
  if ((to.name === 'personal' || to.name === 'usuarios') && authStore.isDocente) {
    next({ name: 'inicio' })
    return
  }

  // 3. Secretarias no acceden a gestión de cuentas de usuario
  if (to.name === 'usuarios' && authStore.isSecretaria) {
    next({ name: 'inicio' })
    return
  }

  // 4. Auditoría accesible para Administrador y Directora
  if (to.name === 'auditoria' && !authStore.isAdmin && !authStore.isDirectora) {
    next({ name: 'inicio' })
    return
  }

  next()
})

export default router
