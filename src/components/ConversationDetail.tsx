import { useState } from 'react'
import { detailsFor } from '../data/details.ts'
import { clock } from '../data/status.ts'
import type { Conversation } from '../data/types.ts'
import { DECISION_TEXT, type Decision } from '../state/console.ts'
import { CheckIcon, ChevronIcon, CloseIcon } from './Icons.tsx'
import styles from './ConversationDetail.module.css'

interface ConversationDetailProps {
  conversation: Conversation
  decision?: Decision
  threshold: number
  onDecide: (decision: Decision) => void
  /** Left out when the detail fills the screen: the toolbar already leads back to the list. */
  onClose?: () => void
  /** The next conversation that waits for a decision, offered once this one is decided. */
  next?: Conversation
  onNext: (id: string) => void
}

type Mode = 'idle' | 'editing' | 'instructing'

/** Beside the list: why the agent stopped, its unsent reply, and what a person can do. */
export function ConversationDetail({ conversation: c, decision, threshold, onDecide, onClose, next, onNext }: ConversationDetailProps) {
  const details = detailsFor(c)
  const [mode, setMode] = useState<Mode>('idle')
  const [text, setText] = useState('')
  const needsDecision = c.handoff?.status === 'waiting' && !decision
  const plan = `${c.customer.plan} plan${c.customer.seats > 1 ? ` · ${c.customer.seats} seats` : ''}`

  const start = (next: Mode) => {
    setMode(next)
    setText(next === 'editing' ? (details.draft ?? '') : '')
  }

  return (
    <aside aria-labelledby="detail-title" className={styles.panel}>
      <header className={styles.header}>
        <div className={styles.titles}>
          <span className={styles.meta}>
            {c.id} · {plan}
          </span>
          <h2 id="detail-title" tabIndex={-1} className={styles.title}>
            {c.customer.name}
          </h2>
          <span className={styles.topic}>{c.topic}</span>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close details" className={styles.close}>
            <CloseIcon />
          </button>
        )}
      </header>

      {needsDecision && (
        <section aria-label="Your decision" className={styles.decision}>
          <div className={styles.why}>
            <strong className={styles.whyTitle}>Your decision is needed</strong>
            {details.why && <span>{details.why}</span>}
          </div>

          <div className={styles.gauge}>
            <div className={styles.gaugeLabels}>
              <span>Agent confidence {c.confidence}%</span>
              <span>Threshold {threshold}%</span>
            </div>
            <div aria-hidden="true" className={styles.gaugeTrack}>
              <span className={styles.gaugeFill} style={{ width: `${c.confidence}%` }} />
              <span className={styles.gaugeMark} style={{ left: `${threshold}%` }} />
            </div>
          </div>

          {details.draft && mode !== 'editing' && (
            <div className={styles.draft}>
              <span className={styles.draftLabel}>Reply drafted by the agent, not sent</span>
              <p>{details.draft}</p>
            </div>
          )}

          {mode === 'idle' && (
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={() => onDecide({ kind: 'approved' })}>
                Approve and send
              </button>
              <button type="button" className={styles.secondary} onClick={() => start('editing')}>
                Edit before sending
              </button>
              <button type="button" className={styles.secondary} onClick={() => onDecide({ kind: 'taken_over' })}>
                Take over
              </button>
              <button type="button" className={styles.secondary} onClick={() => start('instructing')}>
                Send back with an instruction
              </button>
            </div>
          )}

          {mode !== 'idle' && (
            <div className={styles.form}>
              <label htmlFor="detail-text" className={styles.formLabel}>
                {mode === 'editing' ? 'Your reply to the customer' : 'Instruction for the agent'}
              </label>
              <textarea
                id="detail-text"
                rows={mode === 'editing' ? 6 : 3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={mode === 'instructing' ? 'For example: offer the prorated refund only, do not mention the monthly plan.' : undefined}
                className={styles.textarea}
                autoFocus
              />
              {mode === 'instructing' && (
                <span className={styles.hint}>The agent rewrites its reply with your instruction. It comes back here before anything is sent.</span>
              )}
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={!text.trim()}
                  onClick={() => onDecide(mode === 'editing' ? { kind: 'edited' } : { kind: 'sent_back', instruction: text.trim() })}
                >
                  {mode === 'editing' ? 'Send my version' : 'Send to the agent'}
                </button>
                <button type="button" className={styles.secondary} onClick={() => start('idle')}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {decision && (
        <div role="status" className={styles.outcome}>
          <CheckIcon size={16} />
          <span>
            {DECISION_TEXT[decision.kind]}
            {decision.instruction && <q className={styles.instruction}>{decision.instruction}</q>}
          </span>
        </div>
      )}
      {decision && next && (
        <button type="button" className={styles.next} onClick={() => onNext(next.id)}>
          Next decision: {next.customer.name}
          <ChevronIcon />
        </button>
      )}

      {c.handoff?.status === 'with_person' && (
        <p className={styles.note}>
          {c.handoff.assignee ? `${c.handoff.assignee} is answering this customer.` : 'A person is answering this customer.'}
        </p>
      )}

      <section aria-labelledby="detail-steps" className={styles.section}>
        <h3 id="detail-steps" className={styles.sectionTitle}>
          What the agent did
        </h3>
        <ol className={styles.steps}>
          {details.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="detail-transcript" className={styles.section}>
        <h3 id="detail-transcript" className={styles.sectionTitle}>
          Conversation
        </h3>
        <ol className={styles.transcript}>
          {details.messages.map((m, i) => (
            <li key={i} className={styles.message} data-from={m.from}>
              <span className={styles.messageMeta}>
                {m.from === 'customer' ? c.customer.name : m.from === 'agent' ? 'Agent' : 'Event'} · {clock.format(new Date(m.at))}
              </span>
              <span className={styles.bubble}>{m.text}</span>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  )
}
