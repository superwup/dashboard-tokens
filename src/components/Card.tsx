import type { ReactNode } from 'react'
import styles from './Card.module.css'

interface CardProps {
  title: string
  description?: string
  action?: ReactNode
  aside?: ReactNode
  children: ReactNode
  className?: string
}

/** A titled panel. The title also labels the section for screen readers. */
export function Card({ title, description, action, aside, children, className }: CardProps) {
  const id = `card-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <section aria-labelledby={id} className={`${styles.card} ${className ?? ''}`}>
      <header className={styles.header}>
        <div className={styles.titles}>
          <h2 id={id} className={styles.title}>
            {title}
          </h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {aside}
        {action}
      </header>
      {children}
    </section>
  )
}
