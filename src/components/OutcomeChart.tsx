import type { CSSProperties } from 'react'
import type { ChartBucket } from '../data/metrics.ts'
import styles from './OutcomeChart.module.css'

const SERIES = [
  { key: 'resolved', label: 'Resolved by the agent', className: styles.resolved },
  { key: 'handedOff', label: 'Handed to a person', className: styles.handedOff },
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

/** Round axis steps: 1, 2, 5, 10, 20, 50… so the scale reads at a glance. */
function niceTicks(max: number, count = 4) {
  const raw = max / count
  const magnitude = 10 ** Math.floor(Math.log10(raw || 1))
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? 10 * magnitude
  const top = Math.ceil(max / step) * step
  return Array.from({ length: top / step + 1 }, (_, i) => i * step)
}

/** Stacked bars: who closed each conversation, per day or per week. */
export function OutcomeChart({ buckets, unit }: { buckets: ChartBucket[]; unit: 'day' | 'week' }) {
  const max = Math.max(1, ...buckets.map((b) => b.resolved + b.handedOff + b.abandoned))
  const ticks = niceTicks(max)
  const top = ticks.at(-1)!
  const handed = buckets.map((b) => b.handedOff)
  const summary =
    `Stacked bars of conversations per ${unit}, from ${buckets[0]?.label} to ${buckets.at(-1)?.label}. ` +
    `The agent resolves most conversations; handovers to a person range from ${Math.min(...handed)} to ${Math.max(...handed)} per ${unit}.`
  // At most about six labels, so they never overlap.
  const step = Math.max(1, Math.ceil(buckets.length / 6))
  // Each bar keeps a minimum width; the chart scrolls sideways only past that.
  const bars = { '--bars': buckets.length } as CSSProperties

  return (
    <div className={styles.chart}>
      <div aria-hidden="true" className={styles.yAxis}>
        <span className={styles.yTitle}>Conversations per {unit}</span>
        {ticks.map((t) => (
          <span key={t} className={styles.tick} style={{ bottom: `${(t / top) * 100}%` }}>
            {t.toLocaleString('en-GB')}
          </span>
        ))}
      </div>
      <div className={styles.scroll}>
        <div role="img" aria-label={summary} className={styles.plot} style={bars}>
          {ticks.map((t) => (
            <span key={t} aria-hidden="true" className={styles.grid} style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          {buckets.map((b, i) => (
            // Tooltips of the first and last bars open inwards, so they are never cut off.
            <div key={b.span} className={styles.bar} data-edge={i < 2 ? 'start' : i > buckets.length - 3 ? 'end' : undefined}>
              {[...SERIES].reverse().map((s) => {
                const value = b[s.key]
                if (!value) return null
                return (
                  <div key={s.key} className={`${styles.segment} ${s.className}`} style={{ height: `${(value / top) * 100}%` }}>
                    <span aria-hidden="true" className={styles.tooltip}>
                      <strong>{value.toLocaleString('en-GB')}</strong> {s.label.toLowerCase()}
                      <span className={styles.tooltipDate}>{b.span}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div aria-hidden="true" className={styles.axis} style={bars}>
          {buckets.map((b, i) => (
            <span key={b.span}>{i % step === 0 ? b.label : ''}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
