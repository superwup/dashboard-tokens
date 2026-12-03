import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

const KEY = 'comptoir-theme'

function initialTheme(): Theme {
  const saved = localStorage.getItem(KEY)
  return saved === 'dark' ? 'dark' : 'light'
}

/** Light by default; the visitor's choice is remembered. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  const change = (next: Theme) => {
    if (next === theme) return
    // A short cross-fade between themes; skipped when the visitor asks for less motion.
    const root = document.documentElement
    root.classList.add('theming')
    window.setTimeout(() => root.classList.remove('theming'), 650)
    localStorage.setItem(KEY, next)
    setTheme(next)
  }
  return { theme, change }
}
