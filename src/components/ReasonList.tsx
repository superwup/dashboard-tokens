import type { ReasonShare } from '../data/metrics.ts'
import { HANDOFF_REASON_LABEL } from '../data/types.ts'
import styles from './ReasonList.module.css'

export function ReasonList({ reasons }: { reasons: ReasonShare[] }) {
  return (
    <ul className={styles.list}>
      {reasons.map((r) => {
        const pct = Math.round(r.share * 100)
        return (
          <li key={r.reason} className={styles.item}>
            <div className={styles.row}>
              <span>{HANDOFF_REASON_LABEL[r.reason]}</span>
              <span className={styles.pct}>{pct}%</span>
            </div>
            <div aria-hidden="true" className={styles.track}>
              <div className={styles.fill} style={{ width: `${pct}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
