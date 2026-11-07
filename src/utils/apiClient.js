/**
 * Cliente HTTP ligero para la capa Model (Servicios).
 * Maneja peticiones hacia los endpoints /api/* integrados con MySQL.
 */

const API_TIMEOUT_MS = 3000

export async function apiFetch(endpoint, options = {}) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || API_TIMEOUT_MS)

  try {
    const response = await fetch(endpoint, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}))
      throw new Error(errorJson.error || `Error ${response.status}: ${response.statusText}`)
    }

    return await response.json()
  } catch (err) {
    clearTimeout(timeoutId)
    throw err
  }
}

/**
 * Comprueba si la API interna y MySQL están activos y respondiendo.
 */
export async function isApiOnline() {
  try {
    const data = await apiFetch('/api/health', { timeout: 1500 })
    return Boolean(data && data.ok)
  } catch {
    return false
  }
}
