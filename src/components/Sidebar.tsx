import type { DemoState } from '../data/api.ts'
import { ChatIcon, OverviewIcon } from './Icons.tsx'
import styles from './Sidebar.module.css'

export type Route = 'overview' | 'conversations'

interface SidebarProps {
  route: Route
  queueCount?: number
  demo: DemoState
  onDemoChange: (state: DemoState) => void
}

const DEMO_LABEL: Record<DemoState, string> = {
  live: 'Live data',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
}

export function Sidebar({ route, queueCount, demo, onDemoChange }: SidebarProps) {
  return (
    <nav aria-label="Main" className={styles.sidebar}>
      <div className={styles.brand}>
        <span aria-hidden="true" className={styles.logo}>
          C
        </span>
        <span className={styles.brandText}>
          <span className={styles.brandName}>Comptoir</span>
          <span className={styles.brandSub}>Support agent console</span>
        </span>
      </div>

      <ul className={styles.links}>
        <li>
          <a href="#/" aria-current={route === 'overview' ? 'page' : undefined} className={styles.link}>
            <OverviewIcon />
            Overview
          </a>
        </li>
        <li>
          <a href="#/conversations" aria-current={route === 'conversations' ? 'page' : undefined} className={styles.link}>
            <ChatIcon />
            Conversations
            {queueCount ? (
              <span className={styles.count} aria-label={`${queueCount} waiting for a human`}>
                {queueCount}
              </span>
            ) : null}
          </a>
        </li>
      </ul>

      <div className={styles.footer}>
        <div className={styles.status}>
          <span className={styles.statusLabel}>Agent status</span>
          <span className={styles.statusValue}>
            <span aria-hidden="true" className={styles.dot} />
            Live · policy v3.2
          </span>
        </div>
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
