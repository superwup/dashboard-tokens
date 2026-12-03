import { useId } from 'react'
import styles from './ThresholdControl.module.css'

interface ThresholdControlProps {
  applied: number
  preview: number
  onPreview: (value: number) => void
  onApply: () => void
  toPerson: number
  toAgent: number
  belowNow: number
  total: number
}

const plural = (n: number, word: string) => `${n.toLocaleString('en-GB')} ${word}${n === 1 ? '' : 's'}`

/** Drag to preview; nothing changes for the agent until "Apply". */
export function ThresholdControl({ applied, preview, onPreview, onApply, toPerson, toAgent, belowNow, total }: ThresholdControlProps) {
  const id = useId()
  const changed = preview !== applied
  let summary = `This is the current setting. ${plural(belowNow, 'conversation')} of ${total.toLocaleString('en-GB')} fell below it in the last 30 days and reached a person.`
  if (changed) {
    const parts = []
    if (toPerson) parts.push(`${plural(toPerson, 'conversation')} would now go to a person`)
    if (toAgent) parts.push(`${plural(toAgent, 'conversation')} would stay with the agent`)
    summary = `At ${preview}%: ${parts.length ? `${parts.join(', and ')}. They are marked in the list.` : 'no conversation changes side.'}`
  }

  return (
    <section aria-labelledby={`${id}-label`} className={styles.panel}>
      <div className={styles.slider}>
        <div className={styles.labelRow}>
          <label id={`${id}-label`} htmlFor={id} className={styles.label}>
            Handover threshold
          </label>
          <span className={styles.value}>{preview}%</span>
        </div>
        <input
          id={id}
          type="range"
          min={30}
          max={90}
          step={5}
          value={preview}
          onChange={(e) => onPreview(Number(e.target.value))}
          aria-describedby={`${id}-help`}
          className={styles.range}
        />
        <span id={`${id}-help`} className={styles.help}>
          Below this confidence, the agent stops and a person decides. Drag to preview the effect before applying it.
        </span>
      </div>
      <div className={styles.effect}>
        <p role="status" className={styles.summary}>
          {summary}
        </p>
        <div className={styles.actions}>
          <button type="button" onClick={onApply} disabled={!changed} className={styles.primary}>
            Apply to the agent
          </button>
          {changed && (
            <button type="button" onClick={() => onPreview(applied)} className={styles.secondary}>
              Back to {applied}%
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
