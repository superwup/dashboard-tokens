import { readStored, store } from '../data/storage.ts'
import { useEffect, useState } from 'react'

export type Theme = 'light' | 'contrast' | 'dark'

export const THEMES: Theme[] = ['light', 'contrast', 'dark']

export const THEME_LABEL: Record<Theme, string> = {
  light: 'Light',
  contrast: 'High contrast',
  dark: 'Dark',
}

/** The single icon of the collapsed menu walks through the themes in this order. */
export const NEXT_THEME: Record<Theme, Theme> = { light: 'contrast', contrast: 'dark', dark: 'light' }

const KEY = 'comptoir-theme'

function initialTheme(): Theme {
  const saved = readStored(KEY)
  return THEMES.includes(saved as Theme) ? (saved as Theme) : 'light'
}

/** Light by default; the visitor's choice is remembered. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  const change = (next: Theme) => {
    if (next === theme) return
    // A cross-fade between themes; global.css skips it when the visitor asks for less motion.
    const root = document.documentElement
    root.classList.add('theming')
    window.setTimeout(() => root.classList.remove('theming'), 650)
    store(KEY, next)
    setTheme(next)
  }
  return { theme, change }
}
