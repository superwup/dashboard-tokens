import type { ReactNode } from 'react'
import { EmptyState } from '../components/States.tsx'
import { ChatIcon } from '../components/Icons.tsx'
import styles from './Overview.module.css'

/** Placeholder until the filterable list and detail panel land. */
export function Conversations({ headerExtra }: { headerExtra: ReactNode }) {
  return (
    <>
      <header className={styles.header}>
        <div className={styles.titles}>
          <h1 className={styles.title}>Conversations</h1>
          <p className={styles.subtitle}>Every conversation the agent handled, and the ones waiting for a person.</p>
        </div>
        <div className={styles.controls}>{headerExtra}</div>
      </header>
      <EmptyState icon={<ChatIcon size={32} />} title="Coming next">
        The filterable list of conversations and the detail panel are being built.
      </EmptyState>
    </>
  )
}
