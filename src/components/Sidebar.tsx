import { readStored, store } from '../data/storage.ts'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DemoState } from '../data/api.ts'
import { COMPACT, useMediaQuery } from '../hooks/useMediaQuery.ts'
import { NEXT_THEME, THEMES, THEME_LABEL, type Theme } from '../hooks/useTheme.ts'
import { BookIcon, ChatIcon, ContrastIcon, MoonIcon, OverviewIcon, PaletteIcon, SidebarIcon, SlidersIcon, StoreIcon, SunIcon } from './Icons.tsx'
import styles from './Sidebar.module.css'

export type Route = 'overview' | 'conversations' | 'knowledge' | 'settings' | 'marketplace'

interface SidebarProps {
  route: Route
  /** Conversations waiting for the supervisor's decision. */
  decisionCount?: number
  /** The box at the bottom of the menu: agent status, or the handover rule. */
  footnote: { label: string; value: string; live?: boolean }
  demo: DemoState
  onDemoChange: (state: DemoState) => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
  /** Whether the interface settings panel is open. */
  uiOpen: boolean
  onUiToggle: () => void
  /** Interface settings: the menu can take the dark theme whatever the page uses. */
  tone: string
  /** Interface settings: how the current page is marked. */
  active: string
}

const THEME_ICON: Record<Theme, ReactNode> = {
  light: <SunIcon />,
  contrast: <ContrastIcon />,
  dark: <MoonIcon />,
}

const DEMO_LABEL: Record<DemoState, string> = {
  live: 'Live data',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
}

const KEY = 'comptoir-sidebar'

interface NavLinkProps {
  href: string
  current: boolean
  icon: ReactNode
  label: string
  count?: number
}

/** In the collapsed menu the label is hidden visually but kept for screen readers, and shown as a tooltip. */
function NavLink({ href, current, icon, label, count }: NavLinkProps) {
  return (
    <li>
      <a href={href} aria-current={current ? 'page' : undefined} className={styles.link}>
        <span className={styles.icon}>
          {icon}
          {count ? <span aria-hidden="true" className={styles.countDot} /> : null}
        </span>
        <span className={styles.label}>{label}</span>
        {count ? (
          <span className={styles.count}>
            {count}
            <span className="visually-hidden"> need your decision</span>
          </span>
        ) : null}
        <span aria-hidden="true" className={styles.tooltip}>
          {label}
          {count ? ` · ${count} to decide` : ''}
        </span>
      </a>
    </li>
  )
}

export function Sidebar({ route, decisionCount, footnote, demo, onDemoChange, theme, onThemeChange, uiOpen, onUiToggle, tone, active }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => readStored(KEY) === 'collapsed')
  const toggle = () =>
    setCollapsed((c) => {
      store(KEY, c ? 'expanded' : 'collapsed')
      return !c
    })

  // On small screens the menu is a compact bar that opens on demand, so it never collapses to icons.
  const narrow = useMediaQuery(COMPACT)
  const isCollapsed = collapsed && !narrow

  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeMenu = () => {
    if (!narrow || !open) return
    setOpen(false)
    // The links are about to disappear: focus goes back to the button that opened them.
    menuButton.current?.focus()
  }

  // The open menu lies over the page: touching the page, or going elsewhere, closes it.
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onDown = (e: PointerEvent) => !nav.current?.contains(e.target as Node) && close()
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('hashchange', close)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('hashchange', close)
    }
  }, [open])

  return (
    <nav
      ref={nav}
      aria-label="Main"
      className={styles.sidebar}
      data-collapsed={isCollapsed || undefined}
      data-open={open || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape') closeMenu()
      }}
      data-tone={tone}
      data-active={active}
      // A dark menu simply takes the dark theme's tokens.
      data-theme={tone === 'dark' ? 'dark' : undefined}
    >
      <div className={styles.top}>
        {/* The console is drawn as a desktop app window. */}
        <span aria-hidden="true" className={styles.windowControls}>
          <i />
          <i />
          <i />
        </span>
        <div className={styles.brand}>
          <a href="#/" aria-label="Comptoir, go to Overview" className={styles.logo}>
            C
          </a>
          <span className={styles.brandText}>
            <span className={styles.brandName}>Comptoir</span>
            <span className={styles.brandSub}>Support agent console</span>
          </span>
        </div>
        <button type="button" onClick={toggle} aria-expanded={!isCollapsed} aria-label={isCollapsed ? 'Expand menu' : 'Collapse menu'} className={styles.toggle}>
          <SidebarIcon />
          <span aria-hidden="true" className={styles.tooltip}>
            {isCollapsed ? 'Expand menu' : 'Collapse menu'}
          </span>
        </button>
        <button ref={menuButton} type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={styles.menuButton}>
          {open ? 'Close' : 'Menu'}
          {!open && decisionCount ? (
            <span className={styles.count}>
              {decisionCount}
              <span className="visually-hidden"> need your decision</span>
            </span>
          ) : null}
        </button>
      </div>

      <div className={styles.sections} onClick={(e) => (e.target as HTMLElement).closest('a') && closeMenu()}>
        <span className={styles.section}>Supervise</span>
        <ul className={styles.links}>
          <NavLink href="#/" current={route === 'overview'} icon={<OverviewIcon />} label="Overview" />
          <NavLink href="#/conversations" current={route === 'conversations'} icon={<ChatIcon />} label="Conversations" count={decisionCount} />
        </ul>
        <span className={styles.section}>Agent</span>
        <ul className={styles.links}>
          <NavLink href="#/knowledge" current={route === 'knowledge'} icon={<BookIcon />} label="Knowledge base" />
          <NavLink href="#/settings" current={route === 'settings'} icon={<SlidersIcon />} label="Agent settings" />
          <NavLink href="#/marketplace" current={route === 'marketplace'} icon={<StoreIcon />} label="Marketplace" />
        </ul>
      </div>

      <div className={styles.footer}>
        <div className={styles.status} tabIndex={isCollapsed ? 0 : undefined}>
          <span className={styles.statusLabel}>{footnote.label}</span>
          <span className={styles.statusValue}>
            <span aria-hidden="true" className={footnote.live ? styles.dot : styles.ruleDot} />
            <span className={styles.label}>{footnote.value}</span>
          </span>
          <span aria-hidden="true" className={styles.tooltip}>
            {footnote.label}: {footnote.value}
          </span>
        </div>
        <button type="button" aria-expanded={uiOpen}
          onClick={() => {
            closeMenu()
            onUiToggle()
          }}
          className={`${styles.link} ${styles.uiEntry}`}>
          <span className={styles.icon}>
            <PaletteIcon />
          </span>
          <span className={styles.label}>Interface settings</span>
          <span aria-hidden="true" className={styles.tooltip}>
            Interface settings
          </span>
        </button>
        {/* Three themes, icons only; the name shows on hover and is read out by screen readers. */}
        <div role="group" aria-label="Theme" className={styles.themeSeg}>
          {THEMES.map((t) => (
            <button key={t} type="button" aria-pressed={theme === t} aria-label={THEME_LABEL[t]} onClick={() => onThemeChange(t)} className={styles.segOpt}>
              {THEME_ICON[t]}
              <span aria-hidden="true" className={styles.segTip}>
                {THEME_LABEL[t]}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onThemeChange(NEXT_THEME[theme])}
          aria-label={`Theme: ${THEME_LABEL[theme]}. Switch to ${THEME_LABEL[NEXT_THEME[theme]]}`}
          className={styles.themeMini}
        >
          {THEME_ICON[theme]}
          <span aria-hidden="true" className={styles.tooltip}>
            Theme: {THEME_LABEL[theme]}
          </span>
        </button>
        <label className={styles.demo}>
          <span className={styles.statusLabel}>Demo: interface state</span>
          <select value={demo} onChange={(e) => onDemoChange(e.target.value as DemoState)} className={styles.select}>
            {(Object.keys(DEMO_LABEL) as DemoState[]).map((s) => (
              <option key={s} value={s}>
                {DEMO_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </nav>
  )
}
