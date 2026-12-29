import { NOW } from '../data/generate.ts'
import type { Conversation } from '../data/types.ts'
import { HANDOFF_REASON_SHORT } from '../data/types.ts'
import { DECISION_LABEL, useConsoleState } from '../state/console.ts'
import { ConfidenceBar } from './ConfidenceBar.tsx'
import styles from './HandoffQueue.module.css'

function waitingFor(iso: string) {
  const minutes = Math.round((NOW.getTime() - Date.parse(iso)) / 60000)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

/** Conversations a person still owes an answer: a decision to take, or a reply a colleague has started. */
export function HandoffQueue({ queue }: { queue: Conversation[] }) {
  const { decisions, threshold } = useConsoleState()
  const owner = (c: Conversation) => {
    if (decisions[c.id]) return DECISION_LABEL[decisions[c.id].kind]
    return c.handoff!.status === 'with_person' ? `With ${c.handoff!.assignee ?? 'a colleague'}` : null
  }
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Customer</th>
            <th scope="col">Topic</th>
            <th scope="col">Reason</th>
            <th scope="col">Agent confidence</th>
            <th scope="col" className={styles.right}>
              Waiting
            </th>
          </tr>
        </thead>
        <tbody>
          {queue.map((c) => (
            <tr key={c.id} className={styles.row}>
              <td>
                <a href={`#/conversations/${c.id}`} className={styles.customer}>
                  {c.customer.name}
                </a>
                <span className={styles.plan}>
                  {c.customer.plan} plan{c.customer.seats > 1 ? ` · ${c.customer.seats} seats` : ''}
                </span>
              </td>
              <td>{c.topic}</td>
              <td>
                <span className={styles.badge}>{HANDOFF_REASON_SHORT[c.handoff!.reason]}</span>
              </td>
              <td>
                <ConfidenceBar value={c.confidence} threshold={threshold} />
              </td>
              <td className={`${styles.right} ${styles.wait}`}>
                {waitingFor(c.handoff!.at)}
                {owner(c) && <span className={styles.plan}>{owner(c)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
