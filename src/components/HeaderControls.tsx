import type { Theme } from '../hooks/useTheme.ts'
import type { Period } from '../data/types.ts'
import { MoonIcon, SunIcon } from './Icons.tsx'
import styles from './HeaderControls.module.css'

const PERIODS: [Period, string][] = [
  ['7d', '7 days'],
  ['30d', '30 days'],
  ['90d', '90 days'],
]

export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div role="group" aria-label="Period" className={styles.segmented}>
      {PERIODS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} className={styles.segment}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === 'dark'
  return (
    <button type="button" onClick={onToggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} className={styles.toggle}>
      {dark ? <SunIcon /> : <MoonIcon />}
      {dark ? 'Light' : 'Dark'}
    </button>
  )
}
