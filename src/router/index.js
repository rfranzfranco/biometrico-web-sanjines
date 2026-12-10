// Enrutador SPA con guardias globales: vigencia JWT, cambio obligatorio de clave temporal y matriz RBAC.
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { authService } from '../services/authService'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/cambiar-password',
    name: 'cambiar-password',
    component: () => import('../views/CambiarPasswordView.vue'),
    meta: {
      requiresAuth: true,
      passwordChangeOnly: true,
      title: 'Cambio de Contraseña Obligatorio',
    },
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

// Control de Acceso y Protección de Rutas (Guards RBAC + Vigencia JWT)
router.beforeEach((to) => {
  const authStore = useAuthStore()
  let sesionExpirada = false

  if (authStore.isAuthenticated) {
    if (!authStore.verificarVigenciaSesion()) {
      sesionExpirada = true
    }
  } else {
    authStore.checkAuth()
    if (authService.consumirExpiracionDetectada()) {
      sesionExpirada = true
    }
  }

  const requiereAutenticacion = to.matched.some((record) => record.meta?.requiresAuth)
  const esSoloInvitados = to.matched.some((record) => record.meta?.guestOnly)

  if (requiereAutenticacion && !authStore.isAuthenticated) {
    const query = { redirect: to.fullPath }
    if (sesionExpirada) {
      query.expired = '1'
    }
    return { name: 'login', query }
  }

  // Mientras el usuario tenga clave temporal pendiente, toda navegación queda restringida a /cambiar-password.
  if (authStore.isAuthenticated && authStore.debeCambiarContrasena) {
    if (to.name !== 'cambiar-password') {
      return { name: 'cambiar-password' }
    }
    return
  }

  if (authStore.isAuthenticated && !authStore.debeCambiarContrasena && to.name === 'cambiar-password') {
    return { name: 'inicio' }
  }

  if (esSoloInvitados && authStore.isAuthenticated) {
    return { name: 'inicio' }
  }

  // Restricciones RBAC institucionales:
  // 1. Docentes no acceden a Kiosco (físico en secretaría)
  if (to.name === 'kiosco' && authStore.isDocente) {
    return { name: 'inicio' }
  }

  // 2. Docentes no acceden a nómina administrativa ni gestión de usuarios
  if ((to.name === 'personal' || to.name === 'usuarios') && authStore.isDocente) {
    return { name: 'inicio' }
  }

  // 3. Secretarias no acceden a gestión de cuentas de usuario
  if (to.name === 'usuarios' && authStore.isSecretaria) {
    return { name: 'inicio' }
  }

  // 4. Auditoría accesible para Administrador y Directora
  if (to.name === 'auditoria' && !authStore.isAdmin && !authStore.isDirectora) {
    return { name: 'inicio' }
  }
})

export default router
