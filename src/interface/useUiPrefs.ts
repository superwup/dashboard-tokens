import { useEffect, useState } from 'react'
import type { Theme } from '../hooks/useTheme.ts'
import { SETTINGS, UI_DEFAULT, UI_KEYS, tokenOverrides, type UiKey, type UiPrefs } from './presets.ts'

const KEY = 'comptoir-ui'

/** Saved preferences, keeping only the presets that still exist. */
function savedPrefs(): UiPrefs {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<UiPrefs>
    const prefs = { ...UI_DEFAULT }
    for (const k of UI_KEYS) if (SETTINGS[k].options.some((o) => o.id === stored[k])) prefs[k] = stored[k] as string
    return prefs
  } catch {
    return UI_DEFAULT
  }
}

/** Text sizes picked here grow on phones like the default ones do (tokens/compact.json). */
const STEP: Record<string, string> = {
  '--font-size-xs': 'label',
  '--font-size-s': 'text',
  '--font-size-m': 'text',
  '--font-size-section': 'text',
  '--font-size-title': 'title',
}
const onDevice = (name: string, value: string) => (STEP[name] ? `calc(${value} + var(--font-step-${STEP[name]}))` : value)

const diff = (a: UiPrefs, b: UiPrefs) => UI_KEYS.filter((k) => a[k] !== b[k]).length

/**
 * Applies the interface settings to <html> as CSS variables and data attributes.
 * A change shows at once on every screen; it is kept for the next visit only once saved.
 */
export function useUiPrefs(theme: Theme) {
  const [saved, setSaved] = useState<UiPrefs>(savedPrefs)
  const [prefs, setPrefs] = useState<UiPrefs>(saved)
  const [savedNote, setSavedNote] = useState<string | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const vars = tokenOverrides(prefs, theme)
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, onDevice(name, value))
    root.dataset.sideTone = prefs.sideTone
    root.dataset.sideActive = prefs.sideActive
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name)
    }
  }, [prefs, theme])

  const update = (next: Partial<UiPrefs>) => {
    setPrefs((p) => ({ ...p, ...next }))
    setSavedNote(null)
  }
  const set = (key: UiKey, value: string) => update({ [key]: value })
  const setMany = (keys: UiKey[], value: string) => update(Object.fromEntries(keys.map((k) => [k, value])))
  const resetOne = (key: UiKey) => update({ [key]: UI_DEFAULT[key] })
  const reset = () => update(UI_DEFAULT)
  const save = () => {
    let note = 'Saved. Applies to every screen.'
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs))
    } catch {
      note = 'Saved for this visit only.'
    }
    setSaved(prefs)
    setSavedNote(note)
  }
  return { prefs, set, setMany, resetOne, reset, save, savedNote, isDefault: diff(prefs, UI_DEFAULT) === 0, unsavedCount: diff(prefs, saved) }
}

export type UiPrefsState = ReturnType<typeof useUiPrefs>
