/**
 * Utilidades livianas para inspección local de expiración (claim `exp`) de tokens JWT.
 * Los tokens sintéticos sin formato de 3 segmentos (usados en pruebas unitarias) nunca se
 * marcan como expirados para preservar la compatibilidad de Vitest.
 */

function decodificarBase64Url(segmento) {
  const normalizado = String(segmento || '').replace(/-/g, '+').replace(/_/g, '/')
  const padding = normalizado.length % 4
  const padded = padding === 0 ? normalizado : normalizado + '='.repeat(4 - padding)

  if (typeof atob === 'function') {
    const binario = atob(padded)
    const bytes = Uint8Array.from(binario, (ch) => ch.charCodeAt(0))
    if (typeof TextDecoder === 'function') {
      return new TextDecoder().decode(bytes)
    }
    return binario
  }

  return globalThis.Buffer?.from(padded, 'base64').toString('utf8') || ''
}

export function decodificarPayloadJwt(token) {
  if (typeof token !== 'string') return null
  const partes = token.trim().split('.')
  if (partes.length !== 3 || !partes[1]) return null

  try {
    const json = decodificarBase64Url(partes[1])
    if (!json) return null
    const parsed = JSON.parse(json)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function obtenerExpiracionMs(token) {
  const payload = decodificarPayloadJwt(token)
  if (!payload || typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return null
  }
  return payload.exp * 1000
}

export function estaTokenJwtExpirado(token, margenSegundos = 5) {
  const expMs = obtenerExpiracionMs(token)
  if (expMs === null) return false
  return Date.now() >= expMs - Math.max(0, Number(margenSegundos || 0)) * 1000
}
