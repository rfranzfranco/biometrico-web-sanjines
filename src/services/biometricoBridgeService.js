// Cliente HTTP + WebSocket del puente local .NET 9 (127.0.0.1:4150) para el lector DigitalPersona U.are.U 4500.
const ES_ENTORNO_TEST = import.meta.env.MODE === 'test'

const BRIDGE_BASE_URL = (
  import.meta.env.VITE_BIOMETRIC_BRIDGE_URL || 'http://127.0.0.1:4150'
).replace(/\/+$/, '')

const BRIDGE_WS_URL = BRIDGE_BASE_URL.replace(/^http/i, 'ws') + '/ws'

const listeners = new Set()
let socket = null
let reconnectTimer = null
let conectadoWs = false

function notificar(tipo, data) {
  for (const fn of listeners) {
    try {
      fn({ type: tipo, data })
    } catch (err) {
      console.error('Error en listener del puente biométrico:', err)
    }
  }
}

function programarReconexion() {
  if (ES_ENTORNO_TEST || reconnectTimer || listeners.size === 0) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    if (listeners.size > 0) {
      abrirWebSocket()
    }
  }, 3000)
}

function abrirWebSocket() {
  if (ES_ENTORNO_TEST || typeof WebSocket === 'undefined') return
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return
  }

  try {
    socket = new WebSocket(BRIDGE_WS_URL)
  } catch {
    conectadoWs = false
    notificar('bridge_disconnected', {
      message: 'No se pudo conectar al agente local del lector DigitalPersona.',
    })
    programarReconexion()
    return
  }

  socket.onopen = () => {
    conectadoWs = true
    notificar('bridge_connected', { url: BRIDGE_BASE_URL })
  }

  socket.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data)
      if (parsed?.type) {
        notificar(parsed.type, parsed.data)
      }
    } catch {
      // Ignorar tramas no JSON
    }
  }

  socket.onerror = () => {
    // El evento onclose gestiona el estado y la reconexión
  }

  socket.onclose = () => {
    const estabaConectado = conectadoWs
    conectadoWs = false
    socket = null
    if (estabaConectado || listeners.size > 0) {
      notificar('bridge_disconnected', {
        message: 'Agente local del lector DigitalPersona desconectado.',
      })
    }
    programarReconexion()
  }
}

async function bridgeFetch(path, { method = 'GET', body = undefined, timeoutMs = 4000 } = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null

  try {
    const fetchOptions = {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      signal: controller?.signal,
    }
    if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
      fetchOptions.body = JSON.stringify(body)
    }

    const res = await fetch(`${BRIDGE_BASE_URL}${path}`, fetchOptions)

    const data = await res.json().catch(() => null)
    if (!res.ok) {
      throw new Error(data?.error || `Error del agente biométrico (HTTP ${res.status}).`)
    }
    return data
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al comunicar con el agente biométrico local.', {
        cause: err,
      })
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Agente biométrico local no detectado en puerto 4150. Inícielo con "npm run bridge" en biometrico-api-sanjines.',
        { cause: err },
      )
    }
    throw err
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export const biometricoBridgeService = {
  baseUrl: BRIDGE_BASE_URL,
  wsUrl: BRIDGE_WS_URL,

  suscribir(listener) {
    listeners.add(listener)
    if (!ES_ENTORNO_TEST) {
      abrirWebSocket()
    }
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) {
        if (reconnectTimer) {
          clearTimeout(reconnectTimer)
          reconnectTimer = null
        }
        if (socket) {
          try {
            socket.close()
          } catch {
            // Ignorar
          }
          socket = null
          conectadoWs = false
        }
      }
    }
  },

  async consultarEstado() {
    if (ES_ENTORNO_TEST) {
      return {
        ok: true,
        bridgeVersion: 'test',
        lectorConectado: true,
        lectores: [
          {
            serial: 'TEST-U4500',
            producto: 'DigitalPersona U.are.U 4500 (Test)',
            fabricante: 'DigitalPersona',
          },
        ],
        modo: 'idle',
        capturando: false,
        muestrasCompletadas: 0,
        muestrasRequeridas: 4,
      }
    }
    const estado = await bridgeFetch('/api/biometrico/estado', { timeoutMs: 2500 })
    if (listeners.size > 0 && (!socket || socket.readyState !== WebSocket.OPEN)) {
      abrirWebSocket()
    }
    return estado
  },

  async iniciarEnrolamiento() {
    return bridgeFetch('/api/biometrico/enrolar/iniciar', { method: 'POST' })
  },

  async detenerEnrolamiento() {
    if (ES_ENTORNO_TEST) return { ok: true }
    try {
      return await bridgeFetch('/api/biometrico/enrolar/detener', { method: 'POST', timeoutMs: 2000 })
    } catch {
      return { ok: false }
    }
  },

  async iniciarVerificacion() {
    return bridgeFetch('/api/biometrico/verificar/iniciar', { method: 'POST' })
  },

  async detenerVerificacion() {
    if (ES_ENTORNO_TEST) return { ok: true }
    try {
      return await bridgeFetch('/api/biometrico/verificar/detener', { method: 'POST', timeoutMs: 2000 })
    } catch {
      return { ok: false }
    }
  },

  async cotejarHuella({
    featureSetBase64,
    candidatos = [],
    excluirIdPersonal = null,
    excluirNumeroDedo = null,
  }) {
    const resp = await bridgeFetch('/api/biometrico/verificar/cotejar', {
      method: 'POST',
      timeoutMs: 8000,
      body: {
        featureSetBase64,
        candidatos: candidatos.map((c) => ({
          idPersonal: Number(c.id_personal),
          numeroDedo: Number(c.numero_dedo),
          plantillaBase64: c.plantilla_base64,
          nombreCompleto: c.nombre_completo || '',
          ci: c.ci || '',
        })),
        excluirIdPersonal: excluirIdPersonal !== null ? Number(excluirIdPersonal) : null,
        excluirNumeroDedo: excluirNumeroDedo !== null ? Number(excluirNumeroDedo) : null,
      },
    })
    return resp?.data || { coincide: false }
  },
}
