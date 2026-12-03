import { NOW } from '../data/generate.ts'
import type { Conversation } from '../data/types.ts'
import { HANDOFF_REASON_SHORT } from '../data/types.ts'
import styles from './HandoffQueue.module.css'

function waitingFor(iso: string) {
  const minutes = Math.round((NOW.getTime() - Date.parse(iso)) / 60000)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

/** Conversations the agent handed over and no person has picked up yet. */
export function HandoffQueue({ queue }: { queue: Conversation[] }) {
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
            <tr key={c.id}>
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
                <span className={styles.confidence}>
                  <span aria-hidden="true" className={styles.track}>
                    <span className={styles.fill} style={{ width: `${c.confidence}%` }} />
                  </span>
                  {c.confidence}%
                </span>
              </td>
              <td className={`${styles.right} ${styles.wait}`}>{waitingFor(c.handoff!.at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
