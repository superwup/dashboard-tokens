import { useState, useSyncExternalStore, type ReactNode } from 'react'
import type { DemoState } from '../data/api.ts'
import type { Theme } from '../hooks/useTheme.ts'
import { ChatIcon, MoonIcon, OverviewIcon, SidebarIcon } from './Icons.tsx'
import styles from './Sidebar.module.css'

export type Route = 'overview' | 'conversations'

interface SidebarProps {
  route: Route
  queueCount?: number
  demo: DemoState
  onDemoChange: (state: DemoState) => void
  theme: Theme
  onThemeToggle: () => void
}

const DEMO_LABEL: Record<DemoState, string> = {
  live: 'Live data',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
}

const KEY = 'comptoir-sidebar'

// On narrow screens the menu is a top bar, so it never collapses.
const narrowQuery = window.matchMedia('(max-width: 800px)')
const subscribe = (onChange: () => void) => {
  narrowQuery.addEventListener('change', onChange)
  return () => narrowQuery.removeEventListener('change', onChange)
}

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
            <span className="visually-hidden"> waiting for a person</span>
          </span>
        ) : null}
        <span aria-hidden="true" className={styles.tooltip}>
          {label}
          {count ? ` · ${count} waiting` : ''}
        </span>
      </a>
    </li>
  )
}

export function Sidebar({ route, queueCount, demo, onDemoChange, theme, onThemeToggle }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(KEY) === 'collapsed')
  const toggle = () =>
    setCollapsed((c) => {
      localStorage.setItem(KEY, c ? 'expanded' : 'collapsed')
      return !c
    })

  const narrow = useSyncExternalStore(subscribe, () => narrowQuery.matches)
  const isCollapsed = collapsed && !narrow

  return (
    <nav aria-label="Main" className={styles.sidebar} data-collapsed={isCollapsed || undefined}>
      <div className={styles.top}>
        <div className={styles.brand}>
          <span aria-hidden="true" className={styles.logo}>
            C
          </span>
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
      </div>

      <ul className={styles.links}>
        <NavLink href="#/" current={route === 'overview'} icon={<OverviewIcon />} label="Overview" />
        <NavLink href="#/conversations" current={route === 'conversations'} icon={<ChatIcon />} label="Conversations" count={queueCount} />
      </ul>

      <div className={styles.footer}>
        <div className={styles.status} tabIndex={isCollapsed ? 0 : undefined}>
          <span className={styles.statusLabel}>Agent status</span>
          <span className={styles.statusValue}>
            <span aria-hidden="true" className={styles.dot} />
            <span className={styles.label}>Live · policy v3.2</span>
          </span>
          <span aria-hidden="true" className={styles.tooltip}>
            Agent live · policy v3.2
          </span>
        </div>
        <button type="button" role="switch" aria-checked={theme === 'dark'} onClick={onThemeToggle} className={styles.themeSwitch}>
          <span className={styles.themeIcon}>
            <MoonIcon />
          </span>
          <span className={styles.label}>Dark theme</span>
          <span aria-hidden="true" className={styles.track}>
            <span className={styles.thumb} />
          </span>
          <span aria-hidden="true" className={styles.tooltip}>
            Dark theme: {theme === 'dark' ? 'on' : 'off'}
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
