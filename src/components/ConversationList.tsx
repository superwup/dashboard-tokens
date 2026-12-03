import { NOW } from '../data/generate.ts'
import { ago, flipsAt, rowStatus, STATUS_LABEL } from '../data/status.ts'
import { HANDOFF_REASON_SHORT, type Conversation } from '../data/types.ts'
import { DECISION_LABEL, type Decision } from '../state/console.ts'
import { CheckIcon } from './Icons.tsx'
import styles from './ConversationList.module.css'

interface ConversationListProps {
  rows: Conversation[]
  selectedId?: string
  decisions: Record<string, Decision>
  applied: number
  preview: number
  onOpen: (id: string) => void
}

export function ConversationList({ rows, selectedId, decisions, applied, preview, onOpen }: ConversationListProps) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className="visually-hidden">Conversations. Select a customer to open the details beside the list.</caption>
        <thead>
          <tr>
            <th scope="col">Customer and topic</th>
            <th scope="col">Status</th>
            <th scope="col">Confidence</th>
            <th scope="col" className={styles.right}>
              Updated
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const status = rowStatus(c)
            const decision = decisions[c.id]
            const flip = flipsAt(c, applied, preview)
            const below = c.confidence < preview
            return (
              <tr key={c.id} aria-selected={c.id === selectedId} data-decided={decision ? true : undefined} className={styles.row}>
                <td>
                  <button type="button" onClick={() => onOpen(c.id)} className={styles.open} aria-current={c.id === selectedId || undefined}>
                    <span className={styles.customer}>{c.customer.name}</span>
                    <span className={styles.topic}>{c.topic}</span>
                  </button>
                </td>
                <td>
                  <span className={styles.chip} data-status={decision ? 'decided' : status}>
                    {decision && <CheckIcon />}
                    {decision ? DECISION_LABEL[decision.kind] : STATUS_LABEL[status]}
                  </span>
                  <span className={styles.reason}>{c.handoff ? HANDOFF_REASON_SHORT[c.handoff.reason] : 'No hand-off'}</span>
                </td>
                <td>
                  <span className={styles.confidence}>
                    <span aria-hidden="true" className={styles.track}>
                      <span className={styles.fill} data-below={below || undefined} style={{ width: `${c.confidence}%` }} />
                      <span className={styles.mark} style={{ left: `${preview}%` }} />
                    </span>
                    {c.confidence}%
                  </span>
                  {flip && (
                    <span className={styles.flip} data-flip={flip}>
                      {flip === 'to_person' ? 'Would go to a person' : 'Would stay with the agent'}
                    </span>
                  )}
                </td>
                <td className={`${styles.right} ${styles.updated}`}>{ago(c.handoff?.at ?? c.startedAt, NOW)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
