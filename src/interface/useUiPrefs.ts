import { useEffect, useState } from 'react'
import type { Theme } from '../hooks/useTheme.ts'
import { UI_DEFAULT, tokenOverrides, type UiKey, type UiPrefs } from './presets.ts'

const KEY = 'comptoir-ui'

function savedPrefs(): UiPrefs {
  try {
    return { ...UI_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return UI_DEFAULT
  }
}

const same = (a: UiPrefs, b: UiPrefs) => (Object.keys(UI_DEFAULT) as UiKey[]).every((k) => a[k] === b[k])

/**
 * Applies the interface settings to <html> as CSS variables and data attributes.
 * A change shows at once on every screen; it is kept for the next visit only once saved.
 */
export function useUiPrefs(theme: Theme) {
  const [saved, setSaved] = useState<UiPrefs>(savedPrefs)
  const [prefs, setPrefs] = useState<UiPrefs>(saved)

  useEffect(() => {
    const root = document.documentElement
    const vars = tokenOverrides(prefs, theme)
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value)
    root.dataset.sideTone = prefs.sideTone
    root.dataset.sideActive = prefs.sideActive
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name)
    }
  }, [prefs, theme])

  const set = (key: UiKey, value: string) => setPrefs((p) => ({ ...p, [key]: value }))
  const reset = () => setPrefs(UI_DEFAULT)
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(prefs))
    setSaved(prefs)
  }
  return { prefs, set, reset, save, isDefault: same(prefs, UI_DEFAULT), unsaved: !same(prefs, saved) }
}
