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
  const toggle = () =>
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      localStorage.setItem(KEY, next)
      return next
    })
  return { theme, toggle }
}
