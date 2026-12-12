// Cliente HTTP nativo sobre fetch con JWT Bearer, manejo centralizado de 401/403 y descargas Blob.
// Los parámetros de consulta se pasan en la clave `query` y la respuesta devuelve el JSON parseado.
const AUTH_STORAGE_KEY = 'biocheck_auth_session'
const DEFAULT_TIMEOUT_MS = 10_000
const UNAUTHORIZED_COOLDOWN_MS = 1_000

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

let unauthorizedHandler = null
let passwordChangeHandler = null
let ultimoAvisoNoAutorizadoMs = 0

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

export function setPasswordChangeRequiredHandler(handler) {
  passwordChangeHandler = typeof handler === 'function' ? handler : null
}

export function resetUnauthorizedGuard() {
  ultimoAvisoNoAutorizadoMs = 0
}

function notificarSesionInvalida({ status, code, message }) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY)
    }
  } catch {
    // Ignorar errores de almacenamiento restringido
  }

  if (!unauthorizedHandler) return
  // Evita múltiples redirecciones simultáneas si varias peticiones paralelas reciben 401.
  const ahora = Date.now()
  if (ahora - ultimoAvisoNoAutorizadoMs < UNAUTHORIZED_COOLDOWN_MS) return
  ultimoAvisoNoAutorizadoMs = ahora

  unauthorizedHandler({
    status,
    code: code || null,
    reason: code === 'ACCOUNT_INACTIVE' ? 'inactive' : 'expired',
    message,
  })
}

export class ApiError extends Error {
  constructor(
    message,
    { status = 0, code = null, data = null, cause = null, isAuthExpired = false } = {},
  ) {
    super(message, cause ? { cause } : undefined)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.data = data
    this.isAuthExpired = Boolean(isAuthExpired)
  }
}

export function getStoredToken() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.token || null
  } catch {
    return null
  }
}

function buildUrl(path, query = null) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  const base = `${API_BASE_URL}${cleanPath}`
  if (!query) return base

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }
  const qs = params.toString()
  return qs ? `${base}?${qs}` : base
}

function createDeadlineSignal(userSignal, timeoutMs) {
  if (typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') {
    return userSignal
  }
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  if (userSignal && typeof AbortSignal.any === 'function') {
    return AbortSignal.any([userSignal, timeoutSignal])
  }
  return userSignal || timeoutSignal
}

async function parseResponseBody(response) {
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      return await response.json()
    } catch {
      return null
    }
  }
  const text = await response.text()
  return text ? { message: text } : null
}

async function request(
  path,
  {
    method = 'GET',
    body = undefined,
    query = null,
    headers = {},
    auth = true,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal = undefined,
  } = {},
) {
  const url = buildUrl(path, query)
  const requestHeaders = { Accept: 'application/json', ...headers }

  if (auth) {
    const token = getStoredToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  let payload = body
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isFormData && typeof body !== 'string') {
    requestHeaders['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const combinedSignal = createDeadlineSignal(signal, timeoutMs)

  const fetchOptions = {
    method,
    headers: requestHeaders,
    signal: combinedSignal,
  }
  if (payload !== undefined && method !== 'GET' && method !== 'HEAD') {
    fetchOptions.body = payload
  }

  let response
  try {
    response = await fetch(url, fetchOptions)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new ApiError(
        'El servidor tardó demasiado en responder. Verifique que el backend Express esté en ejecución.',
        { status: 0, code: 'TIMEOUT', cause: err },
      )
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('La petición fue cancelada.', { status: 0, code: 'ABORTED', cause: err })
    }
    throw new ApiError(
      'No se pudo conectar con el servidor API. Verifique que biometrico-api-sanjines esté activo en el puerto 3001.',
      { status: 0, code: 'NETWORK_ERROR', cause: err },
    )
  }

  const data = await parseResponseBody(response)

  if (!response.ok) {
    const msg =
      data?.error ||
      data?.message ||
      `Error del servidor (HTTP ${response.status}).`
    const esSesionInvalida =
      auth &&
      (response.status === 401 ||
        (response.status === 403 && data?.code === 'ACCOUNT_INACTIVE'))

    if (esSesionInvalida) {
      notificarSesionInvalida({
        status: response.status,
        code: data?.code || null,
        message: msg,
      })
    } else if (auth && response.status === 403 && data?.code === 'PASSWORD_CHANGE_REQUIRED') {
      passwordChangeHandler?.()
    }

    throw new ApiError(msg, {
      status: response.status,
      code: data?.code || null,
      data,
      isAuthExpired: esSesionInvalida,
    })
  }

  return data
}

function extraerNombreArchivo(contentDisposition) {
  if (!contentDisposition) return ''
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim())
    } catch {
      return utf8Match[1].trim()
    }
  }
  const simpleMatch = /filename="?([^";]+)"?/i.exec(contentDisposition)
  return simpleMatch?.[1]?.trim() || ''
}

async function getBlob(
  path,
  {
    query = null,
    headers = {},
    auth = true,
    timeoutMs = 20_000,
    signal = undefined,
  } = {},
) {
  const url = buildUrl(path, query)
  const requestHeaders = { ...headers }

  if (auth) {
    const token = getStoredToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  const combinedSignal = createDeadlineSignal(signal, timeoutMs)

  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: requestHeaders,
      signal: combinedSignal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new ApiError(
        'El servidor tardó demasiado en responder al descargar el documento.',
        { status: 0, code: 'TIMEOUT', cause: err },
      )
    }
    throw new ApiError(
      'No se pudo conectar con el servidor para descargar el archivo.',
      { status: 0, code: 'NETWORK_ERROR', cause: err },
    )
  }

  if (!response.ok) {
    const data = await parseResponseBody(response)
    const msg =
      data?.error || data?.message || `Error al descargar el archivo (HTTP ${response.status}).`
    const esSesionInvalida =
      auth &&
      (response.status === 401 ||
        (response.status === 403 && data?.code === 'ACCOUNT_INACTIVE'))

    if (esSesionInvalida) {
      notificarSesionInvalida({
        status: response.status,
        code: data?.code || null,
        message: msg,
      })
    } else if (auth && response.status === 403 && data?.code === 'PASSWORD_CHANGE_REQUIRED') {
      passwordChangeHandler?.()
    }

    throw new ApiError(msg, {
      status: response.status,
      code: data?.code || null,
      data,
      isAuthExpired: esSesionInvalida,
    })
  }

  const blob = await response.blob()
  const contentType = response.headers.get('content-type') || blob.type || 'application/octet-stream'
  const filename = extraerNombreArchivo(response.headers.get('content-disposition'))
  return { blob, contentType, filename }
}

export const apiClient = {
  baseUrl: API_BASE_URL,
  request,
  getBlob,
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
}
