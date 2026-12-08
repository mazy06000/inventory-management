import { ref, computed, watch } from 'vue'

const THEME_KEY = 'app-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

// localStorage can throw (private mode, blocked storage); treat that as "no saved choice"
const readSavedTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'dark' || saved === 'light' ? saved : null
  } catch {
    return null
  }
}

const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches

// Module-level state so every caller shares one theme.
// An explicit user choice wins; otherwise follow the OS setting.
const hasSavedChoice = ref(readSavedTheme() !== null)
const theme = ref(readSavedTheme() ?? (systemPrefersDark() ? 'dark' : 'light'))

// tokens.css swaps every colour token under :root[data-theme="dark"]
const applyTheme = (value) => {
  document.documentElement.dataset.theme = value
}

watch(theme, applyTheme)

// While the user has not picked a theme, keep tracking OS changes live.
// Once they toggle, their saved choice is final and OS changes are ignored.
if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia(DARK_QUERY).addEventListener('change', (event) => {
    if (!hasSavedChoice.value) theme.value = event.matches ? 'dark' : 'light'
  })
}

/**
 * Sets data-theme on <html> synchronously. Called from main.js before the app
 * mounts so the first paint already uses the right palette (no light flash).
 */
export function initTheme() {
  applyTheme(theme.value)
}

export function useTheme() {
  const isDark = computed(() => theme.value === 'dark')

  const toggleTheme = () => {
    theme.value = isDark.value ? 'light' : 'dark'
    hasSavedChoice.value = true
    try {
      localStorage.setItem(THEME_KEY, theme.value)
    } catch {
      // Ignore storage failures; the choice just will not persist
    }
  }

  return { theme, isDark, toggleTheme }
}
