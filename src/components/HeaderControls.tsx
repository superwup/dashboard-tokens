import type { Period } from '../data/types.ts'
import styles from './HeaderControls.module.css'

const PERIODS: [Period, string][] = [
  ['7d', '7 days'],
  ['30d', '30 days'],
  ['90d', '90 days'],
]

/** 7, 30 or 90 days; no option is pressed while a custom range is on. */
export function PeriodPicker({ value, onChange }: { value: Period | null; onChange: (p: Period) => void }) {
  return (
    <div role="group" aria-label="Period" className={styles.segmented}>
      {PERIODS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} className={styles.segment}>
          <span className="wl" data-label={label}>
            {label}
          </span>
        </button>
      ))}
    </div>
  )
}
