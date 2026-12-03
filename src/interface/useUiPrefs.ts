import { useEffect, useState } from 'react'
import type { Theme } from '../hooks/useTheme.ts'
import { UI_DEFAULT, tokenOverrides, type UiKey, type UiPrefs } from './presets.ts'

const KEY = 'comptoir-ui'

function initialPrefs(): UiPrefs {
  try {
    return { ...UI_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return UI_DEFAULT
  }
}

/** Applies the interface settings to <html> as CSS variables and data attributes, and remembers them. */
export function useUiPrefs(theme: Theme) {
  const [prefs, setPrefs] = useState<UiPrefs>(initialPrefs)

  useEffect(() => {
    const root = document.documentElement
    const vars = tokenOverrides(prefs, theme)
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value)
    root.dataset.sideTone = prefs.sideTone
    root.dataset.sideActive = prefs.sideActive
    localStorage.setItem(KEY, JSON.stringify(prefs))
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name)
    }
  }, [prefs, theme])

  const set = (key: UiKey, value: string) => setPrefs((p) => ({ ...p, [key]: value }))
  const reset = () => setPrefs(UI_DEFAULT)
  const isDefault = (Object.keys(UI_DEFAULT) as UiKey[]).every((k) => prefs[k] === UI_DEFAULT[k])
  return { prefs, set, reset, isDefault }
}
