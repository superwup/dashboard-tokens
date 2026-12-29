import styles from './ConfidenceBar.module.css'

interface ConfidenceBarProps {
  value: number
  /** Marked on the bar; below it, the bar takes the handover colour. */
  threshold: number
}

/** How sure the agent was, against the level where it must hand over. Same reading on every screen. */
export function ConfidenceBar({ value, threshold }: ConfidenceBarProps) {
  return (
    <span className={styles.confidence}>
      <span aria-hidden="true" className={styles.track}>
        <span className={styles.fill} data-below={value < threshold || undefined} style={{ width: `${value}%` }} />
        <span className={styles.mark} style={{ left: `${threshold}%` }} />
      </span>
      {value}%
    </span>
  )
}
