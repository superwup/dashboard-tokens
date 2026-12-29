import { useEffect, useRef, useState } from 'react'
import { DAY, FIRST_DAY, TODAY, formatDay, rangeDays, type DayRange } from '../data/metrics.ts'
import { COMPACT, useMediaQuery } from '../hooks/useMediaQuery.ts'
import { CalendarIcon, ChevronIcon } from './Icons.tsx'
import styles from './DateRangePicker.module.css'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

/** Months counted from year 0, so "the next month" is just +1. */
const monthIndex = (t: number) => new Date(t).getUTCFullYear() * 12 + new Date(t).getUTCMonth()
const FIRST_MONTH = monthIndex(FIRST_DAY)
const LAST_MONTH = monthIndex(TODAY)
const plural = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

interface Props {
  value: DayRange
  /** True when the range does not come from a 7 / 30 / 90 day shortcut. */
  custom: boolean
  onChange: (range: DayRange) => void
}

type Field = 'from' | 'to'

/**
 * A custom date range: Start and End fields, two months side by side.
 * On a small screen it rises from the bottom, one month at a time.
 * Nothing changes on the page until Apply.
 */
export function DateRangePicker({ value, custom, onChange }: Props) {
  const [field, setField] = useState<Field | null>(null)
  const [from, setFrom] = useState(value.from)
  const [to, setTo] = useState<number | null>(value.to)
  const [month, setMonth] = useState(LAST_MONTH - 1)
  const compact = useMediaQuery(COMPACT)
  // The latest month the left (or only) calendar can show.
  const lastStart = compact ? LAST_MONTH : LAST_MONTH - 1
  const root = useRef<HTMLDivElement>(null)

  const close = () => setField(null)
  const open = (which: Field) => {
    if (field) return setField(field === which ? null : which)
    setFrom(value.from)
    setTo(value.to)
    setMonth(compact ? monthIndex(which === 'from' ? value.from : value.to) : Math.max(FIRST_MONTH, lastStart))
    setField(which)
  }

  // Esc or a click outside closes the picker without changing anything.
  useEffect(() => {
    if (!field) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setField(null)
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setField(null)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [field])

  const pick = (t: number) => {
    if (field === 'from') {
      setFrom(t)
      if (to !== null && t > to) setTo(null)
    } else if (t < from) {
      setFrom(t)
      setTo(null)
    } else {
      setTo(t)
    }
    setField('to')
  }

  const apply = () => {
    if (to === null) return
    onChange({ from, to })
    close()
  }

  const end = to ?? from
  const hint =
    field === 'from'
      ? 'Choose the first day'
      : to === null
        ? 'Now choose the last day'
        : `${plural(rangeDays({ from, to }))} selected · data from ${formatDay(FIRST_DAY)}`

  const renderMonth = (m: number) => {
    const year = Math.floor(m / 12)
    const first = Date.UTC(year, m % 12, 1)
    const length = new Date(Date.UTC(year, (m % 12) + 1, 0)).getUTCDate()
    const lead = (new Date(first).getUTCDay() + 6) % 7
    return (
      <div className={styles.month}>
        <div className={styles.monthTitle}>
          {MONTHS[m % 12]} {year}
        </div>
        <div className={styles.grid}>
          {WEEKDAYS.map((d) => (
            <span key={d} aria-hidden="true" className={styles.weekday}>
              {d}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`lead-${i}`} />
          ))}
          {Array.from({ length }, (_, i) => {
            const t = first + i * DAY
            const weekday = new Date(t).getUTCDay()
            const disabled = t < FIRST_DAY || t > TODAY
            const inRange = t >= from && t <= end
            const edge = t === from || t === to
            return (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => pick(t)}
                data-in={inRange || undefined}
                data-start={inRange && (t === from || i === 0 || weekday === 1) ? true : undefined}
                data-end={inRange && (t === end || i === length - 1 || weekday === 0) ? true : undefined}
                data-edge={edge || undefined}
                data-today={t === TODAY || undefined}
                aria-pressed={edge}
                aria-label={`${formatDay(t)} ${year}${disabled ? ', no data' : ''}${t === from ? ', start' : ''}${t === to ? ', end' : ''}`}
                className={styles.day}
              >
                <span>{i + 1}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div ref={root} role="group" aria-label="Custom date range" data-custom={custom || undefined} className={styles.range}>
      <button
        type="button"
        aria-expanded={field === 'from'}
        aria-haspopup="dialog"
        onClick={() => open('from')}
        className={styles.trigger}
      >
        <CalendarIcon />
        <span className={styles.key}>From</span>{' '}
        <span className={styles.value}>{formatDay(value.from)}</span>
        <span className="visually-hidden">. Choose a start date</span>
      </button>
      <span aria-hidden="true" className={styles.arrow}>
        →
      </span>
      <button
        type="button"
        aria-expanded={field === 'to'}
        aria-haspopup="dialog"
        onClick={() => open('to')}
        className={styles.trigger}
      >
        <CalendarIcon />
        <span className={styles.key}>To</span>{' '}
        <span className={styles.value}>{formatDay(value.to)}</span>
        <span className="visually-hidden">. Choose an end date</span>
      </button>

      {field && (
        <div role="dialog" aria-label="Choose a date range" className={styles.popover}>
          <div className={styles.fields}>
            <button type="button" aria-pressed={field === 'from'} onClick={() => setField('from')} className={styles.field}>
              <span className={styles.fieldKey}>Start</span>
              <span className={styles.fieldValue}>{formatDay(from)}</span>
            </button>
            <span aria-hidden="true" className={styles.arrow}>
              →
            </span>
            <button type="button" aria-pressed={field === 'to'} data-empty={to === null || undefined} onClick={() => setField('to')} className={styles.field}>
              <span className={styles.fieldKey}>End</span>
              <span className={styles.fieldValue}>{to === null ? 'Pick a day' : formatDay(to)}</span>
            </button>
          </div>
          <div className={styles.months}>
            <button type="button" onClick={() => setMonth(month - 1)} disabled={month <= FIRST_MONTH} aria-label="Previous month" className={`${styles.nav} ${styles.prev}`}>
              <ChevronIcon direction="left" />
            </button>
            <button type="button" onClick={() => setMonth(month + 1)} disabled={month >= lastStart} aria-label="Next month" className={`${styles.nav} ${styles.next}`}>
              <ChevronIcon />
            </button>
            {renderMonth(month)}
            {!compact && renderMonth(month + 1)}
          </div>
          <div className={styles.footer}>
            <span role="status" className={styles.hint}>
              {hint}
            </span>
            <button type="button" onClick={close} className={styles.cancel}>
              Cancel
            </button>
            <button type="button" onClick={apply} disabled={to === null} className={styles.apply}>
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
