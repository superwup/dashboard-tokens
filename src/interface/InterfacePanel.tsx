import { useEffect, useRef, useState } from 'react'
import { CloseIcon } from '../components/Icons.tsx'
import type { Theme } from '../hooks/useTheme.ts'
import { DENSITY, DETAIL_GROUPS, MAIN_GROUPS, SETTINGS, SETTING_TOKENS, UI_DEFAULT, colourOnCard, optionFor, type UiKey } from './presets.ts'
import type { UiPrefsState } from './useUiPrefs.ts'
import styles from './InterfacePanel.module.css'

interface InterfacePanelProps {
  /** The panel uses the opposite theme to the page, so it never blends with what it changes. */
  tone: Theme
  /** The page's theme: colours and contrast are checked against it. */
  theme: Theme
  ui: UiPrefsState
  onClose: () => void
}

const UndoIcon = () => (
  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7v6h6" />
    <path d="M3.5 13a9 9 0 1 0 2.6-6.4L3 9.5" />
  </svg>
)
const ShareIcon = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" />
    <path d="m7 8 5-5 5 5" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)
const Chevron = () => (
  <svg aria-hidden="true" className={styles.chev} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="m9 6 6 6-6 6" />
  </svg>
)

export function InterfacePanel({ tone, theme, ui, onClose }: InterfacePanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [more, setMore] = useState(false)
  const [exported, setExported] = useState<{ json: string; count: number } | null>(null)
  const { prefs } = ui

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (exported) setExported(null)
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, exported])

  const densityId = DENSITY.keys.every((k) => prefs[k] === prefs[DENSITY.keys[0]]) ? prefs[DENSITY.keys[0]] : null
  const densityLabel = DENSITY.options.find((o) => o.id === densityId)?.label ?? 'Custom'
  const detailKeys = DETAIL_GROUPS.flatMap((g) => g.keys)
  const detailChanged = detailKeys.filter((k) => prefs[k] !== UI_DEFAULT[k]).length

  const exportTokens = () => {
    const style = getComputedStyle(document.documentElement)
    const tokens = Object.fromEntries(SETTING_TOKENS.map((t) => [t, style.getPropertyValue(t).trim()]))
    const data = { name: 'Comptoir console tokens', theme, exportedAt: new Date().toISOString(), presets: prefs, tokens }
    setExported({ json: JSON.stringify(data, null, 2), count: SETTING_TOKENS.length })
  }

  const row = (key: UiKey) => <SettingRow key={key} k={key} theme={theme} ui={ui} />

  return (
    <aside aria-labelledby="ui-title" data-theme={tone} className={styles.panel}>
      <div className={styles.head}>
        <div className={styles.headRow}>
          <h2 id="ui-title" className={styles.title}>
            Interface settings
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close interface settings" className={styles.close}>
            <CloseIcon />
          </button>
        </div>
        <p className={styles.sub}>Each setting is a design token. A blue dot marks what differs from the default.</p>
      </div>

      <section className={styles.group} aria-labelledby="ui-density">
        <h3 id="ui-density" className={styles.groupTitle}>
          Density
        </h3>
        <div className={styles.row}>
          <div className={styles.rowHead}>
            <span className={styles.label}>Preset</span>
            <span className={styles.value}>{densityLabel}</span>
          </div>
          <div role="group" aria-label="Density" className={styles.seg}>
            {DENSITY.options.map((o) => (
              <button key={o.id} type="button" aria-pressed={o.id === densityId} onClick={() => ui.setMany(DENSITY.keys, o.id)} className={styles.opt}>
                <span className="wl" data-label={o.label}>
                  {o.label}
                </span>
              </button>
            ))}
          </div>
          <span className={styles.note}>Sets spacing, text size and menu rows at once.</span>
        </div>
      </section>

      {MAIN_GROUPS.map((g) => (
        <section key={g.title} className={styles.group}>
          <h3 className={styles.groupTitle}>{g.title}</h3>
          {g.keys.map(row)}
        </section>
      ))}

      <button type="button" className={styles.more} aria-expanded={more} onClick={() => setMore(!more)}>
        <Chevron />
        <span>Adjust each value</span>
        <span className={styles.moreCount} data-has={detailChanged > 0}>
          {detailChanged > 0 ? `${detailChanged} changed` : 'All default'}
        </span>
      </button>
      {more &&
        DETAIL_GROUPS.map((g) => (
          <section key={g.title} className={styles.group}>
            <h3 className={styles.groupTitle}>{g.title}</h3>
            {g.keys.map(row)}
          </section>
        ))}

      {/* Fixed at the bottom of the panel: changes show at once, and are kept once saved. */}
      <div className={styles.foot}>
        <span role="status" className={styles.status}>
          {ui.unsavedCount > 0 ? `${ui.unsavedCount} unsaved ${ui.unsavedCount === 1 ? 'change' : 'changes'}` : (ui.savedNote ?? 'All changes saved')}
        </span>
        <div className={styles.actions}>
          <button type="button" onClick={ui.reset} disabled={ui.isDefault} className={styles.secondary}>
            Reset
          </button>
          <span className={styles.spacer} />
          <button type="button" onClick={exportTokens} className={styles.secondary} title="Export the current tokens as a JSON file">
            <ShareIcon />
            Export
          </button>
          <button type="button" onClick={ui.save} disabled={ui.unsavedCount === 0} className={styles.save}>
            Save
          </button>
        </div>
      </div>

      {exported && <ExportSheet {...exported} theme={theme} onClose={() => setExported(null)} />}
    </aside>
  )
}

function SettingRow({ k, theme, ui }: { k: UiKey; theme: Theme; ui: UiPrefsState }) {
  const setting = SETTINGS[k]
  const current = optionFor(setting, ui.prefs)
  const changed = ui.prefs[k] !== UI_DEFAULT[k]
  const labelId = `ui-${k}`
  const check = k === 'accent' || k === 'handover' ? colourOnCard(k, ui.prefs, theme) : null
  const detail = check ? check.fg : current.value?.replace(/ px/g, 'px')
  const passes = check ? check.ratio >= 4.5 : false

  return (
    <div className={styles.row}>
      <div className={styles.rowHead}>
        <span id={labelId} className={styles.label}>
          {setting.label}
          {changed && (
            <span className={styles.dot} title="Changed from default">
              <span className="visually-hidden">changed</span>
            </span>
          )}
        </span>
        {changed && (
          <button type="button" className={styles.undo} onClick={() => ui.resetOne(k)} aria-label={`Reset ${setting.label.toLowerCase()} to default`} title="Back to default">
            <UndoIcon />
          </button>
        )}
        <span className={styles.value}>{current.value ?? current.label}</span>
      </div>
      <div role="group" aria-labelledby={labelId} className={styles.seg}>
        {setting.options.map((o) => (
          <button key={o.id} type="button" aria-pressed={o.id === current.id} onClick={() => ui.set(k, o.id)} className={styles.opt}>
            {o.swatch && <span aria-hidden="true" className={styles.swatch} style={{ background: o.swatch }} />}
            <span className="wl" data-label={o.label}>
              {o.label}
            </span>
          </button>
        ))}
      </div>
      <div className={styles.meta}>
        <code className={styles.token}>
          {setting.token}
          {detail ? ` · ${detail}` : ''}
        </code>
        {check && (
          <span className={styles.aa} data-ok={passes} title={`Contrast of this colour as text on a card: ${check.ratio.toFixed(2)}:1. WCAG AA asks for 4.5:1 for body text.`}>
            AA {passes ? '✓' : '✗'} {check.ratio.toFixed(1)}:1
          </span>
        )}
      </div>
    </div>
  )
}

function ExportSheet({ json, count, theme, onClose }: { json: string; count: number; theme: Theme; onClose: () => void }) {
  const [copy, setCopy] = useState<'ok' | 'fail' | null>(null)
  const [download, setDownload] = useState<'ok' | 'fail' | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => closeRef.current?.focus(), [])

  const doCopy = () => {
    if (!navigator.clipboard) return setCopy('fail')
    navigator.clipboard.writeText(json).then(
      () => setCopy('ok'),
      () => setCopy('fail'),
    )
  }
  const doDownload = () => {
    try {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'comptoir-tokens.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setDownload('ok')
    } catch {
      setDownload('fail')
    }
  }
  const note =
    copy === 'fail' || download === 'fail'
      ? 'This browser blocked it. Select the text above and copy it.'
      : copy === 'ok'
        ? 'Copied to the clipboard. Paste it into tokens/*.json.'
        : download === 'ok'
          ? 'Check your Downloads folder.'
          : 'Same structure as the files the build turns into CSS variables.'

  return (
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="ui-x-title">
      <div className={styles.sheetCard}>
        <div className={styles.sheetHead}>
          <ShareIcon />
          <div className={styles.sheetTitles}>
            <h3 id="ui-x-title">Export tokens</h3>
            <p>
              {count} tokens · {theme === 'contrast' ? 'high contrast' : theme} theme · comptoir-tokens.json
            </p>
          </div>
          <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Close export">
            <CloseIcon />
          </button>
        </div>
        <pre className={styles.code} tabIndex={0} aria-label="Exported tokens as JSON">
          {json}
        </pre>
        <p className={styles.note} role="status">
          {note}
        </p>
        <div className={styles.sheetActions}>
          <button type="button" className={styles.secondary} data-done={copy === 'ok'} onClick={doCopy}>
            {copy === 'ok' ? '✓ Copied' : 'Copy JSON'}
          </button>
          <button type="button" className={styles.save} data-done={download === 'ok'} onClick={doDownload}>
            {download === 'ok' ? '✓ Downloaded' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  )
}
