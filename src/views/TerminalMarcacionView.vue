<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAsistenciaStore } from '../stores/asistenciaStore'
import {
  AnimateIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  ClockIcon,
  FingerprintIcon,
  HistoryIcon,
  MaximizeIcon,
  MinimizeIcon,
  PlayIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  TriangleAlertIcon,
  UserIcon,
  Volume2Icon,
  VolumeXIcon,
  XIcon,
} from '../components/animate-ui/icons'

const asistenciaStore = useAsistenciaStore()

// Nómina de funcionarios disponibles para el simulador de pruebas
const listaPersonal = computed(() => asistenciaStore.personalSimulacion)
const funcionarioSeleccionadoId = ref(1)
const esPantallaCompleta = ref(false)

// Reloj digital en vivo
const horaActual = ref('')
const fechaActualLarga = ref('')
let timerReloj = null

function actualizarReloj() {
  const ahora = new Date()
  const hh = String(ahora.getHours()).padStart(2, '0')
  const mm = String(ahora.getMinutes()).padStart(2, '0')
  const ss = String(ahora.getSeconds()).padStart(2, '0')
  horaActual.value = `${hh}:${mm}:${ss}`

  fechaActualLarga.value = ahora.toLocaleDateString('es-BO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

onMounted(async () => {
  actualizarReloj()
  timerReloj = setInterval(actualizarReloj, 1000)

  await Promise.all([
    asistenciaStore.cargarMarcaciones(asistenciaStore.fechaHoyISO()),
    asistenciaStore.cargarPersonalSimulacion(),
    asistenciaStore.conectarKioscoBiometrico(),
  ])
  if (listaPersonal.value.length > 0) {
    funcionarioSeleccionadoId.value = listaPersonal.value[0].id_personal
  }

  document.addEventListener('fullscreenchange', onFullScreenChange)
})

onBeforeUnmount(async () => {
  if (timerReloj) clearInterval(timerReloj)
  document.removeEventListener('fullscreenchange', onFullScreenChange)
  await asistenciaStore.desconectarKioscoBiometrico()
})

function onFullScreenChange() {
  esPantallaCompleta.value = !!document.fullscreenElement
}

function alternarPantallaCompleta() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {})
  } else {
    document.exitFullscreen().catch(() => {})
  }
}

function setPresetHora(hhmm) {
  asistenciaStore.horaPruebaLector = hhmm
}

async function ejecutarSimulacion() {
  if (!funcionarioSeleccionadoId.value) return
  await asistenciaStore.procesarMarcacion({
    idPersonal: Number(funcionarioSeleccionadoId.value),
    fechaISO: asistenciaStore.fechaPruebaLector,
    horaStr: asistenciaStore.horaPruebaLector,
    observaciones: 'Registro desde Banco de Pruebas del Kiosco',
  })
}

async function onSensorClick() {
  if (asistenciaStore.estadoEscaner === 'leyendo') return
  if (asistenciaStore.panelSimulacionVisible) {
    await ejecutarSimulacion()
    return
  }
  if (!asistenciaStore.sensorConectado) {
    await asistenciaStore.consultarEIniciarVerificacionLector()
  }
}

const etiquetaLector = computed(() => {
  if (asistenciaStore.sensorConectado) {
    return `${asistenciaStore.lectorProducto || 'DigitalPersona U.are.U 4500'} (Listo)`
  }
  if (asistenciaStore.puenteConectado) {
    return 'Lector USB desconectado'
  }
  return 'Servicio biométrico sin conexión'
})

const totalHuellasTexto = computed(() => {
  const n = asistenciaStore.plantillasCotejo.length
  if (n > 0) {
    return `${n} huella${n === 1 ? '' : 's'} activa${n === 1 ? '' : 's'}`
  }
  return `${listaPersonal.value.length} funcionarios con horario`
})

const subtituloEscaner = computed(() => {
  if (asistenciaStore.estadoEscaner === 'leyendo') {
    return 'Verificando identidad y horario institucional...'
  }
  if (asistenciaStore.estadoEscaner === 'exito') {
    return 'Marcación registrada correctamente en el sistema.'
  }
  if (asistenciaStore.estadoEscaner === 'rechazo') {
    return 'Verifique el detalle del aviso inferior e intente nuevamente.'
  }
  if (asistenciaStore.sensorConectado) {
    return 'Apoye su dedo registrado sobre el lector óptico DigitalPersona U.are.U 4500.'
  }
  return 'Conecte el lector USB DigitalPersona U.are.U 4500 o abra el Panel de Prueba para evaluar horarios.'
})

// Estilos dinámicos del sensor biométrico
const colorSensorClase = computed(() => {
  switch (asistenciaStore.estadoEscaner) {
    case 'leyendo':
      return 'border-primary text-primary bg-primary bg-opacity-10 scanner-reading'
    case 'exito':
      return 'border-success text-success bg-success bg-opacity-10'
    case 'rechazo':
      return 'border-danger text-danger bg-danger bg-opacity-10'
    default:
      return asistenciaStore.sensorConectado
        ? 'border-primary border-opacity-50 text-primary bg-primary bg-opacity-10 scanner-pulse'
        : 'border-secondary border-opacity-50 text-secondary bg-body-tertiary'
  }
})
</script>

<template>
  <div class="d-flex flex-column gap-4 select-none">
    <!-- 0. BARRA SUPERIOR DE LA ESTACIÓN (ESTADO DEL SENSOR Y ACCIONES)           -->
    <header class="card border shadow-xs rounded-4 p-3 bg-body">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <!-- Indicador de Hardware / Sensor Biométrico USB -->
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div
            class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill border small fw-bold"
            :class="
              asistenciaStore.sensorConectado
                ? 'bg-success bg-opacity-10 border-success border-opacity-25 text-success'
                : asistenciaStore.puenteConectado
                  ? 'bg-warning bg-opacity-10 border-warning border-opacity-25 text-warning-emphasis'
                  : 'bg-danger bg-opacity-10 border-danger border-opacity-25 text-danger'
            "
          >
            <span
              class="spinner-grow spinner-grow-sm"
              :class="
                asistenciaStore.sensorConectado
                  ? 'text-success'
                  : asistenciaStore.puenteConectado
                    ? 'text-warning'
                    : 'text-danger'
              "
              role="status"
              style="width: 8px; height: 8px"
            ></span>
            <FingerprintIcon :size="16" animate-on-hover complete-on-stop />
            <span>{{ etiquetaLector }}</span>
          </div>

          <div class="d-none d-md-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-body-tertiary border small fw-semibold text-secondary">
            <ShieldCheckIcon :size="14" animate-on-view class="text-primary" />
            <span>{{ totalHuellasTexto }}</span>
          </div>

          <div class="d-none d-lg-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-primary bg-opacity-10 text-primary small fw-bold">
            <ClockIcon :size="14" animate-on-view />
            <span>Turno Mañana (08:00 - 12:30 • Tol: {{ asistenciaStore.toleranciaOficial }} min)</span>
          </div>
        </div>

        <!-- Controles de la Terminal (Audio, Fullscreen, Pruebas) -->
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm d-flex align-items-center gap-2 rounded-pill px-3"
              :class="asistenciaStore.audioHabilitado ? 'btn-outline-primary' : 'btn-outline-secondary'"
              @click="asistenciaStore.toggleAudio"
              :title="asistenciaStore.audioHabilitado ? 'Sonido de confirmación activado' : 'Sonido silenciado'"
            >
              <component :is="asistenciaStore.audioHabilitado ? Volume2Icon : VolumeXIcon" :size="16" />
              <span class="d-none d-sm-inline small">{{ asistenciaStore.audioHabilitado ? 'Sonido Activo' : 'Silenciado' }}</span>
            </button>
          </AnimateIcon>

          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 rounded-pill px-3"
              @click="alternarPantallaCompleta"
              title="Alternar Pantalla Completa"
            >
              <component :is="esPantallaCompleta ? MinimizeIcon : MaximizeIcon" :size="16" />
              <span class="d-none d-sm-inline small">{{ esPantallaCompleta ? 'Salir' : 'Pantalla Completa' }}</span>
            </button>
          </AnimateIcon>

          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-sm d-flex align-items-center gap-2 rounded-pill px-3"
              :class="asistenciaStore.panelSimulacionVisible ? 'btn-primary' : 'btn-outline-primary'"
              @click="asistenciaStore.togglePanelSimulacion"
            >
              <SlidersHorizontalIcon :size="15" />
              <span class="small">Panel de Prueba</span>
            </button>
          </AnimateIcon>
        </div>
      </div>
    </header>

    <!-- 1. ÁREA PRINCIPAL: HISTORIAL LATERAL + ESTACIÓN CENTRAL INTERACTIVA       -->
    <div class="row g-4 align-items-stretch">
      <!-- 1.1. PANEL LATERAL IZQUIERDO: ÚLTIMAS MARCACIONES DEL DÍA -->
      <div class="col-lg-4">
        <div class="card border shadow-xs rounded-4 p-4 h-100 d-flex flex-column justify-content-between bg-body">
          <div>
            <div class="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom">
              <div class="d-flex align-items-center gap-3">
                <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
                  <HistoryIcon :size="20" animate-on-view />
                </div>
                <div>
                  <h2 class="h6 fw-bold mb-0 text-body">Últimas Marcaciones</h2>
                  <small class="text-secondary" style="font-size: 0.75rem">Registros de la jornada en curso</small>
                </div>
              </div>
              <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                <button
                  type="button"
                  class="btn btn-icon-sm btn-outline-secondary rounded-circle"
                  @click="asistenciaStore.cargarMarcaciones(asistenciaStore.fechaHoyISO())"
                  title="Refrescar lista"
                >
                  <RefreshCwIcon :size="14" animation="rotate" />
                </button>
              </AnimateIcon>
            </div>

            <!-- Estado Error -->
            <div
              v-if="asistenciaStore.errorMessage && asistenciaStore.ultimasMarcaciones.length === 0"
              class="alert alert-danger py-2 small text-center"
              role="alert"
            >
              <div class="mb-2">{{ asistenciaStore.errorMessage }}</div>
              <button
                type="button"
                class="btn btn-xs btn-outline-danger rounded-pill px-3"
                @click="asistenciaStore.cargarMarcaciones(asistenciaStore.fechaHoyISO())"
              >
                Reintentar
              </button>
            </div>

            <!-- Estado Vacío -->
            <div
              v-else-if="asistenciaStore.ultimasMarcaciones.length === 0"
              class="text-center py-5 text-secondary"
            >
              <ClockIcon :size="36" animate-on-view class="text-secondary opacity-50 mb-2" />
              <p class="small fw-semibold mb-1">Sin marcaciones hoy</p>
              <small class="text-secondary opacity-75">Las marcas aparecerán aquí en tiempo real.</small>
            </div>

            <!-- Lista de Marcaciones Recientes -->
            <div v-else class="d-flex flex-column gap-2 overflow-auto" style="max-height: 480px">
              <div
                v-for="m in asistenciaStore.ultimasMarcaciones"
                :key="m.id_asistencia"
                class="p-3 rounded-3 border bg-body-tertiary transition-surface"
              >
                <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                  <div class="d-flex align-items-center gap-2 small fw-bold text-body font-monospace">
                    <ClockIcon :size="13" class="text-secondary" />
                    <span>{{ m.horaFormateada }}</span>
                  </div>
                  <div class="d-flex align-items-center gap-1">
                    <span
                      class="badge text-uppercase"
                      :class="m.esEntrada ? 'bg-primary' : 'bg-secondary'"
                      style="font-size: 0.65rem"
                    >
                      {{ m.tipo_marca }}
                    </span>
                    <span
                      class="badge text-uppercase"
                      :class="{
                        'bg-success': m.esPuntual,
                        'bg-warning text-dark': m.esTolerancia,
                        'bg-danger': m.esAtraso,
                      }"
                      style="font-size: 0.65rem"
                    >
                      {{ m.esPuntual ? 'Puntual' : m.esTolerancia ? 'Tolerancia' : `${m.minutos_atraso}m Atraso` }}
                    </span>
                  </div>
                </div>

                <div class="fw-semibold text-truncate small text-body">
                  {{ m.nombre_funcionario || m.funcionario?.nombreCompleto || 'Funcionario' }}
                </div>
                <div class="d-flex justify-content-between text-secondary" style="font-size: 0.72rem">
                  <span>{{ m.cargo || m.funcionario?.nombreCargo || 'Personal' }}</span>
                  <span>CI: {{ m.ci || m.funcionario?.ci || 'S/D' }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="pt-3 mt-3 border-top text-center text-secondary small">
            <span>U.E. Sanjinés 1 • Sistema de Registro Biométrico</span>
          </div>
        </div>
      </div>

      <!-- 1.2. PANEL CENTRAL: KIOSCO EN VIVO CON RELOJ Y ESCÁNER INTERACTIVO -->
      <div class="col-lg-8">
        <div class="card border shadow-xs rounded-4 p-4 p-md-5 h-100 d-flex flex-column justify-content-between text-center bg-body">
          <!-- Reloj Digital Gigante Institucional -->
          <div>
            <div class="d-inline-flex align-items-center justify-content-center gap-2 mb-2 px-3 py-1 rounded-pill bg-body-tertiary border">
              <span
                class="spinner-grow spinner-grow-sm"
                :class="asistenciaStore.sensorConectado ? 'text-success' : 'text-warning'"
                role="status"
                style="width: 8px; height: 8px"
              ></span>
              <span class="text-uppercase fw-bold text-secondary small" style="letter-spacing: 0.05em">
                Terminal de Marcación Biométrica • U.E. Sanjinés 1
              </span>
            </div>

            <div class="display-2 fw-extrabold text-primary font-monospace tracking-tight mb-1">
              {{ horaActual || '08:00:00' }}
            </div>
            <div class="text-secondary text-capitalize fs-6 mb-4">
              {{ fechaActualLarga }}
            </div>

            <!-- Zona Interactiva de Huella Dactilar -->
            <div class="py-3">
              <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                <div
                  class="p-4 p-md-5 rounded-circle border border-3 d-inline-flex justify-content-center align-items-center mb-3 cursor-pointer transition-surface overflow-hidden"
                  :class="colorSensorClase"
                  role="button"
                  @click="onSensorClick"
                  :title="
                    asistenciaStore.panelSimulacionVisible
                      ? 'Haga clic para simular asistencia con el funcionario seleccionado'
                      : 'Apoye su dedo en el lector físico DigitalPersona U.are.U 4500'
                  "
                  style="width: 160px; height: 160px"
                >
                  <img
                    v-if="asistenciaStore.ultimaPreviewHuella"
                    :src="asistenciaStore.ultimaPreviewHuella"
                    alt=""
                    style="width: 112px; height: 112px; object-fit: contain; border-radius: 50%"
                    @error="asistenciaStore.ultimaPreviewHuella = null"
                  />
                  <FingerprintIcon
                    v-else
                    :size="80"
                    :animate="asistenciaStore.estadoEscaner !== 'espera' ? true : undefined"
                    :loop="asistenciaStore.estadoEscaner !== 'espera'"
                    :loop-delay="700"
                  />
                </div>
              </AnimateIcon>

              <!-- Mensaje de Estado del Escáner -->
              <h3 class="h4 fw-bold mb-1 text-body">
                {{ asistenciaStore.mensajeEscaner }}
              </h3>
              <p class="text-secondary small mb-0 max-w-md mx-auto">
                {{ subtituloEscaner }}
              </p>
            </div>
          </div>

          <!-- Toast / Tarjeta Flotante de Marcación Exitosa o Rechazada -->
          <div v-if="asistenciaStore.toastVisible && asistenciaStore.toastDatos" class="mt-4 text-start">
            <!-- Caso Marcación Válida -->
            <div
              v-if="asistenciaStore.toastDatos.esValido"
              class="alert border-0 rounded-4 p-3 shadow-sm mb-0"
              :class="asistenciaStore.toastDatos.asistencia.esAtraso ? 'alert-warning' : 'alert-success'"
            >
              <div class="d-flex align-items-center justify-content-between gap-3">
                <div class="d-flex align-items-center gap-3">
                  <div
                    class="p-3 rounded-circle text-white flex-shrink-0"
                    :class="asistenciaStore.toastDatos.asistencia.esAtraso ? 'bg-warning text-dark' : 'bg-success'"
                  >
                    <component
                      :is="asistenciaStore.toastDatos.asistencia.esAtraso ? TriangleAlertIcon : CircleCheckIcon"
                      :size="28"
                      animate
                    />
                  </div>
                  <div>
                    <div class="d-flex align-items-center gap-2">
                      <span
                        class="badge text-uppercase"
                        :class="asistenciaStore.toastDatos.asistencia.esAtraso ? 'bg-danger' : 'bg-success'"
                      >
                        {{ asistenciaStore.toastDatos.asistencia.tipo_marca }}
                        {{
                          asistenciaStore.toastDatos.asistencia.esAtraso
                            ? `con Atraso (${asistenciaStore.toastDatos.asistencia.minutos_atraso} min)`
                            : 'Puntual'
                        }}
                      </span>
                      <small class="text-secondary font-monospace fw-bold">{{ asistenciaStore.toastDatos.asistencia.horaFormateada }}</small>
                    </div>
                    <h4 class="h6 fw-bold mb-0 text-body mt-1">
                      {{ asistenciaStore.toastDatos.funcionario?.nombreCompleto || asistenciaStore.toastDatos.asistencia.nombre_funcionario }}
                    </h4>
                    <small class="text-secondary d-block">
                      {{ asistenciaStore.toastDatos.funcionario?.nombreCargo || asistenciaStore.toastDatos.asistencia.cargo }} • CI: {{ asistenciaStore.toastDatos.funcionario?.ci || asistenciaStore.toastDatos.asistencia.ci }}
                    </small>
                    <small v-if="asistenciaStore.toastDatos.asistencia.observaciones" class="text-secondary d-block mt-1" style="font-size: 0.74rem">
                      {{ asistenciaStore.toastDatos.asistencia.observaciones }}
                    </small>
                  </div>
                </div>
                <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    type="button"
                    class="btn btn-icon-xs btn-outline-secondary rounded-circle"
                    @click="asistenciaStore.cerrarToast"
                  >
                    <XIcon :size="16" />
                  </button>
                </AnimateIcon>
              </div>
            </div>

            <!-- Caso Marcación Rechazada / Duplicada -->
            <div
              v-else
              class="alert alert-danger border-0 rounded-4 p-3 shadow-sm mb-0"
            >
              <div class="d-flex align-items-center justify-content-between gap-3">
                <div class="d-flex align-items-center gap-3">
                  <div class="p-3 rounded-circle bg-danger text-white flex-shrink-0">
                    <CircleAlertIcon :size="28" animate />
                  </div>
                  <div>
                    <span class="badge bg-danger text-uppercase">Marcación No Admitida</span>
                    <h4 class="h6 fw-bold mb-0 text-danger mt-1">
                      {{ asistenciaStore.toastDatos.motivoRechazo || 'Rechazado' }}
                    </h4>
                    <small class="text-secondary">
                      {{ asistenciaStore.toastDatos.funcionario?.nombreCompleto || 'Funcionario no identificado' }}
                    </small>
                  </div>
                </div>
                <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
                  <button
                    type="button"
                    class="btn btn-icon-xs btn-outline-secondary rounded-circle"
                    @click="asistenciaStore.cerrarToast"
                  >
                    <XIcon :size="16" />
                  </button>
                </AnimateIcon>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. PANEL DE PRUEBAS / SIMULADOR PARA EVALUACIÓN EN TIEMPO REAL            -->
    <div
      v-if="asistenciaStore.panelSimulacionVisible"
      class="card border border-primary border-opacity-25 shadow-sm rounded-4 p-4 bg-body"
    >
      <div class="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom">
        <div class="d-flex align-items-center gap-2">
          <div class="stat-icon-badge bg-primary bg-opacity-10 text-primary">
            <SlidersHorizontalIcon :size="20" animate-on-view />
          </div>
          <div>
            <h3 class="h6 fw-bold mb-0 text-body">Banco de Pruebas de Marcación Biométrica</h3>
            <small class="text-secondary">
              Evalúa la regla normativa de {{ asistenciaStore.toleranciaOficial }} min en cualquier fecha y hora (simulada o con tu dedo en el lector físico)
            </small>
          </div>
        </div>
        <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
          <button
            type="button"
            class="btn btn-icon-xs btn-outline-secondary rounded-circle"
            @click="asistenciaStore.togglePanelSimulacion"
          >
            <XIcon :size="16" />
          </button>
        </AnimateIcon>
      </div>

      <div class="row g-3 align-items-end">
        <!-- Selector de Funcionario -->
        <div class="col-md-3">
          <label class="form-label small fw-bold text-secondary mb-1" for="simPersonal">
            Funcionario a simular:
          </label>
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body-tertiary text-secondary">
              <UserIcon :size="15" />
            </span>
            <select
              id="simPersonal"
              v-model="funcionarioSeleccionadoId"
              class="form-select"
            >
              <option
                v-for="p in listaPersonal"
                :key="p.id_personal"
                :value="p.id_personal"
              >
                {{ p.nombreCompleto }} ({{ p.cargo }})
              </option>
            </select>
          </div>
        </div>

        <!-- Selector de Fecha de Prueba -->
        <div class="col-sm-6 col-md-2">
          <label class="form-label small fw-bold text-secondary mb-1" for="simFecha">
            Fecha de prueba:
          </label>
          <input
            id="simFecha"
            v-model="asistenciaStore.fechaPruebaLector"
            type="date"
            class="form-control form-control-sm font-monospace fw-semibold"
          />
        </div>

        <!-- Selector de Hora -->
        <div class="col-sm-6 col-md-2">
          <label class="form-label small fw-bold text-secondary mb-1" for="simHora">
            Hora de prueba:
          </label>
          <input
            id="simHora"
            v-model="asistenciaStore.horaPruebaLector"
            type="time"
            class="form-control form-control-sm font-monospace fw-semibold"
          />
        </div>

        <!-- Presets Rápidos -->
        <div class="col-md-3">
          <label class="form-label small fw-bold text-secondary mb-1">
            Preajustes de horario normativo:
          </label>
          <div class="d-flex flex-wrap gap-1">
            <button
              type="button"
              class="btn btn-xs btn-outline-success rounded-pill px-2"
              @click="setPresetHora('07:45')"
              title="Entrada Anticipada"
            >
              07:45
            </button>
            <button
              type="button"
              class="btn btn-xs btn-outline-primary rounded-pill px-2"
              @click="setPresetHora('08:00')"
              title="Entrada en Punto"
            >
              08:00
            </button>
            <button
              type="button"
              class="btn btn-xs btn-outline-warning rounded-pill px-2"
              @click="setPresetHora('08:04')"
              title="Dentro de tolerancia (Puntual, 0 min atraso)"
            >
              08:04
            </button>
            <button
              type="button"
              class="btn btn-xs btn-outline-danger rounded-pill px-2"
              @click="setPresetHora('08:15')"
              title="Con atraso tras tolerancia"
            >
              08:15
            </button>
            <button
              type="button"
              class="btn btn-xs btn-outline-secondary rounded-pill px-2"
              @click="setPresetHora('12:35')"
              title="Salida Regular"
            >
              12:35
            </button>
          </div>
        </div>

        <!-- Botón de Ejecución de Marcación -->
        <div class="col-md-2">
          <AnimateIcon animate-on-hover animate-on-tap complete-on-stop as-child>
            <button
              type="button"
              class="btn btn-primary btn-sm w-100 d-flex align-items-center justify-content-center gap-2 fw-bold"
              :disabled="listaPersonal.length === 0"
              @click="ejecutarSimulacion"
            >
              <PlayIcon :size="16" />
              <span>Simular Dactilar</span>
            </button>
          </AnimateIcon>
        </div>
      </div>

      <!-- Opción para evaluar horario de prueba con el dedo real en el U.are.U 4500 -->
      <div class="form-check form-switch mt-3 pt-3 border-top small">
        <input
          id="swHoraPruebaLector"
          v-model="asistenciaStore.usarHoraPruebaEnLector"
          type="checkbox"
          class="form-check-input cursor-pointer"
        />
        <label for="swHoraPruebaLector" class="form-check-label text-secondary cursor-pointer">
          Aplicar esta fecha y hora de prueba también cuando apoye el dedo en el lector físico <strong>U.are.U 4500</strong> (si está desactivado, usa el reloj oficial en tiempo real).
        </label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.btn-xs {
  font-size: 0.72rem;
  padding: 0.2rem 0.5rem;
}
</style>
