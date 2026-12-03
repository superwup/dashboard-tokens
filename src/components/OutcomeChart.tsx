import type { ChartBucket } from '../data/metrics.ts'
import styles from './OutcomeChart.module.css'

const SERIES = [
  { key: 'resolved', label: 'Resolved by agent', className: styles.resolved },
  { key: 'handedOff', label: 'Handed to a human', className: styles.handedOff },
  { key: 'abandoned', label: 'Abandoned', className: styles.abandoned },
] as const

export function OutcomeLegend() {
  return (
    <ul className={styles.legend}>
      {SERIES.map((s) => (
        <li key={s.key}>
          <span aria-hidden="true" className={`${styles.swatch} ${s.className}`} />
          {s.label}
        </li>
      ))}
    </ul>
  )
}

/** Stacked bars: who closed each conversation, per day or per week. */
export function OutcomeChart({ buckets }: { buckets: ChartBucket[] }) {
  const max = Math.max(1, ...buckets.map((b) => b.resolved + b.handedOff + b.abandoned))
  const handed = buckets.map((b) => b.handedOff)
  const summary =
    `Stacked bars from ${buckets[0]?.label} to ${buckets.at(-1)?.label}. ` +
    `The agent resolves most conversations; hand-offs to humans range from ${Math.min(...handed)} to ${Math.max(...handed)} per bar.`
  // Label every bar when there are few, otherwise about one in four.
  const step = buckets.length > 14 ? Math.ceil(buckets.length / 8) : 1

  return (
    <div className={styles.scroll}>
      <div role="img" aria-label={summary} className={styles.plot} style={{ minWidth: buckets.length * 14 }}>
        {buckets.map((b) => (
          <div key={b.label} className={styles.bar} title={`${b.label}: ${b.resolved} resolved, ${b.handedOff} handed off, ${b.abandoned} abandoned`}>
            <div className={styles.abandoned} style={{ height: `${(b.abandoned / max) * 100}%` }} />
            <div className={styles.handedOff} style={{ height: `${(b.handedOff / max) * 100}%` }} />
            <div className={styles.resolved} style={{ height: `${(b.resolved / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className={styles.axis} style={{ minWidth: buckets.length * 14 }}>
        {buckets.map((b, i) => (
          <span key={b.label}>{i % step === 0 ? b.label : ''}</span>
        ))}
      </div>
    </div>
  )
}
