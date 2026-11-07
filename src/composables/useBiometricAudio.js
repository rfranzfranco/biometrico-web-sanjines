/**
 * Composable para síntesis de audio de retroalimentación en la terminal biométrica
 * Utiliza Web Audio API nativa para evitar dependencias de archivos multimedia externos.
 */
export function useBiometricAudio() {
  function getAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    return new AudioCtx()
  }

  // Tono armónico doble para marcación exitosa y puntual
  function playSuccess() {
    try {
      const ctx = getAudioContext()
      if (!ctx) return

      const now = ctx.currentTime

      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()

      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(587.33, now) // D5
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12) // A5

      osc2.type = 'triangle'
      osc2.frequency.setValueAtTime(1174.66, now + 0.08) // D6

      gain.gain.setValueAtTime(0.2, now)
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35)

      osc1.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)

      osc1.start(now)
      osc2.start(now + 0.08)
      osc1.stop(now + 0.35)
      osc2.stop(now + 0.35)
    } catch {
      // Ignorar errores si el usuario aún no interactuó con el DOM
    }
  }

  // Tono de advertencia de tolerancia superada (atraso registrado)
  function playWarning() {
    try {
      const ctx = getAudioContext()
      if (!ctx) return

      const now = ctx.currentTime

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(440, now) // A4
      osc.frequency.setValueAtTime(370, now + 0.12) // F#4

      gain.gain.setValueAtTime(0.18, now)
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.3)
    } catch {
      // Audio context ignore
    }
  }

  // Tono de error (huella rechazada o doble marcación consecutiva)
  function playError() {
    try {
      const ctx = getAudioContext()
      if (!ctx) return

      const now = ctx.currentTime

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'square'
      osc.frequency.setValueAtTime(220, now)
      osc.frequency.setValueAtTime(180, now + 0.15)

      gain.gain.setValueAtTime(0.15, now)
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.35)
    } catch {
      // Audio context ignore
    }
  }

  return {
    playSuccess,
    playWarning,
    playError,
  }
}

