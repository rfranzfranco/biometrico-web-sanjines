# BioCheck Sanjinés

Plataforma web institucional para el control de asistencia biométrica dactilar del personal docente y administrativo de la **Unidad Educativa José Ignacio de Sanjinés 1** (Oruro, Bolivia).

## Arquitectura y Pila Tecnológica

El cliente web funciona como una **Single Page Application (SPA)** desarrollada bajo la metodología **UWE (UML-based Web Engineering)** y el patrón arquitectónico **MVVM**:

- **Framework**: **Vue.js 3** (`^3.5.42`) con Composition API (`<script setup>`) y Vite (`^8.2.2`).
- **Enrutamiento y Estado (ViewModels)**: **Vue Router** (`^5.3.1`) con guardias RBAC y **Pinia** (`^4.0.3`).
- **Interfaz Visual y Animación**: **Bootstrap 5.3**, **Bootstrap Icons** e iconos animados de **Animate UI Vue** (`@animate-ui/vue` y `motion-v`) en `src/components/animate-ui/icons/`.
- **Pruebas y Calidad**: **Vitest**, `@vue/test-utils`, `eslint` y `oxlint`.

### Capas MVVM en `src/`

- `src/models/`: 14 clases de dominio (`Personal`, `Cargo`, `Usuario`, `Rol`, `HuellaBiometrica`, `Turno`, `Horario`, `DiaProgramacion`, `AsignacionHorario`, `Asistencia`, `Justificacion`, `TipoLicencia`, `PlanillaMes`, `Auditoria`).
- `src/services/`: Capa de acceso a datos desacoplada (`authService`, `personalService`, `asistenciaService`, `horarioService`, `justificacionService`, `reporteService`, `usuarioService`, `auditoriaService`, `huellaService`, `cargoService`).
- `src/stores/`: ViewModels reactivos en Pinia que concentran estado, reglas de tolerancia (5 minutos), audio Web API y trazabilidad sin lógica de negocio en las vistas.
- `src/views/` y `src/layouts/`: 10 vistas SPA y contenedor maestro `AppLayout.vue` con `SidebarInstitucional` y `TopbarInstitucional`.

## Comandos del Proyecto

```sh
npm install
```

### Servidor de Desarrollo

```sh
npm run dev
```

### Compilación de Producción

```sh
npm run build
```

### Pruebas Unitarias (Vitest)

```sh
npm run test:unit
```

### Verificación Estática (Oxlint y ESLint)

```sh
npm run lint
```

## Documentación Metodológica Asociada

La especificación UWE completa, los diagramas nativos en Enterprise Architect 12 (`diagramas_uwe.EAP`) y el documento oficial consolidado se encuentran en la carpeta `../Documentacion_UWE/`.
