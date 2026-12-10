// Composable global de tema Claro/Oscuro sincronizado con data-bs-theme y localStorage.
import { ref, computed } from 'vue'

const THEME_STORAGE_KEY = 'biocheck_theme'

// Inicializar estado a partir de localStorage o preferencia del sistema
function getInitialTheme() {
  const saved = localStorage.getItem(THEME_STORAGE_KEY)
  if (saved === 'dark' || saved === 'light') {
    return saved
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

const currentTheme = ref(getInitialTheme())

export function useTheme() {
  const isDark = computed(() => currentTheme.value === 'dark')

  function applyTheme(theme) {
    currentTheme.value = theme
    document.documentElement.setAttribute('data-bs-theme', theme)
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }

  function toggleTheme() {
    const next = currentTheme.value === 'dark' ? 'light' : 'dark'
    applyTheme(next)
  }

  function initTheme() {
    applyTheme(currentTheme.value)
  }

  return {
    theme: currentTheme,
    isDark,
    toggleTheme,
    initTheme,
  }
}

