import type { ReactNode } from 'react'
import styles from './States.module.css'

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <section role="alert" className={styles.error}>
      <div className={styles.errorText}>
        <strong className={styles.errorTitle}>{title}</strong>
        <span>{message} Conversations are still being handled; only this view is affected.</span>
      </div>
      <button type="button" className={styles.errorButton} onClick={onRetry}>
        Try again
      </button>
    </section>
  )
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={styles.empty}>
      <span className={styles.emptyIcon}>{icon}</span>
      <h2 className={styles.emptyTitle}>{title}</h2>
      <p className={styles.emptyText}>{children}</p>
      {action}
    </section>
  )
}
