import { useEffect, useRef } from 'react'
import { CloseIcon } from '../components/Icons.tsx'
import type { Theme } from '../hooks/useTheme.ts'
import { GROUPS, optionFor, type UiKey, type UiPrefs } from './presets.ts'
import styles from './InterfacePanel.module.css'

interface InterfacePanelProps {
  /** The panel uses the opposite theme to the page, so it never blends with what it changes. */
  tone: Theme
  prefs: UiPrefs
  isDefault: boolean
  unsaved: boolean
  onSet: (key: UiKey, value: string) => void
  onReset: () => void
  onSave: () => void
  onClose: () => void
}

export function InterfacePanel({ tone, prefs, isDefault, unsaved, onSet, onReset, onSave, onClose }: InterfacePanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <aside aria-labelledby="ui-title" data-theme={tone} className={styles.panel}>
      <div className={styles.head}>
        <h2 id="ui-title" className={styles.title}>
          Interface settings
        </h2>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close interface settings" className={styles.close}>
          <CloseIcon />
        </button>
      </div>
      <p className={styles.intro}>Each setting is a design token. Pick a preset and the screen updates at once.</p>

      {GROUPS.map((group) => (
        <section key={group.title} className={styles.group}>
          <h3 className={styles.groupTitle}>{group.title}</h3>
          {group.settings.map((setting) => {
            const current = optionFor(setting, prefs)
            const labelId = `ui-${setting.key}`
            return (
              <div key={setting.key} className={styles.setting}>
                <div className={styles.settingHead}>
                  <span id={labelId}>{setting.label}</span>
                  <span className={styles.value}>{current.value ?? current.label}</span>
                </div>
                <div role="group" aria-labelledby={labelId} className={styles.seg}>
                  {setting.options.map((o) => (
                    <button key={o.id} type="button" aria-pressed={o.id === current.id} onClick={() => onSet(setting.key, o.id)} className={styles.opt}>
                      {o.swatch && <span aria-hidden="true" className={styles.swatch} style={{ background: o.swatch }} />}
                      <span className="wl" data-label={o.label}>
                        {o.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </section>
      ))}

      {/* Fixed at the bottom of the panel: changes show at once, and are kept once saved. */}
      <div className={styles.bar}>
        <span role="status" className={styles.saveState}>
          <span aria-hidden="true" className={unsaved ? styles.dotUnsaved : styles.dotSaved} />
          {unsaved ? 'Unsaved changes' : 'All changes saved'}
        </span>
        <div className={styles.barActions}>
          <button type="button" onClick={onReset} disabled={isDefault} className={styles.reset}>
            Reset
          </button>
          <button type="button" onClick={onSave} disabled={!unsaved} className={styles.save}>
            Save
          </button>
        </div>
      </div>
    </aside>
  )
}
