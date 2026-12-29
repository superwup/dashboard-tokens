import type { Kpi } from '../data/metrics.ts'
import styles from './KpiCard.module.css'

export function KpiCard({ kpi }: { kpi: Kpi }) {
  return (
    <div className={styles.kpi}>
      <dt className={styles.label}>{kpi.label}</dt>
      <dd className={styles.value}>{kpi.value}</dd>
      <dd className={styles.delta}>
        <span className={styles[kpi.trend]}>{kpi.delta}</span> <span className={styles.versus}>vs previous period</span>
      </dd>
    </div>
  )
}

export function KpiSkeleton() {
  return (
    <div className={styles.kpi} aria-hidden="true">
      <div className="skeleton" style={{ height: 12, width: '60%' }} />
      <div className="skeleton" style={{ height: 28, width: '45%' }} />
      <div className="skeleton" style={{ height: 10, width: '70%' }} />
    </div>
  )
}
