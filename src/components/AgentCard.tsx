import { MIN_REVIEWS_TO_RATE, TRIAL_DAYS, priceInclVat, type MarketAgent } from '../data/marketplace.ts'
import { CheckIcon, LockIcon } from './Icons.tsx'
import styles from './AgentCard.module.css'

const STATUS_LABEL = {
  available: 'Available',
  trial: 'Trial',
  approval: 'Waiting for approval',
  failed: 'Activation failed',
  installed: 'Installed',
} as const

function Rating({ rating, reviews }: { rating: number; reviews: number }) {
  if (reviews < MIN_REVIEWS_TO_RATE) {
    return (
      <p className={styles.rating}>
        <span className={styles.new}>New</span>
        {reviews} {reviews === 1 ? 'review' : 'reviews'}, too few to rate yet
      </p>
    )
  }
  return (
    <p className={styles.rating}>
      <span>
        <strong>{rating.toFixed(1)}</strong>
        <span aria-hidden="true">/5</span>
        <span className="visually-hidden"> out of 5</span>
      </span>
      <span aria-hidden="true">·</span>
      {reviews} reviews
    </p>
  )
}

/** What happens next for this agent, and the one action that fits it. */
function Footer({ agent, onAction }: { agent: MarketAgent; onAction: (id: string, action: string) => void }) {
  const s = agent.status
  const act = (action: string) => () => onAction(agent.id, action)
  switch (s.kind) {
    case 'available':
      if (agent.price === null)
        return (
          <footer className={styles.footer}>
            <p className={styles.note}>Free, included in your plan. It starts as soon as an admin adds it.</p>
            <button type="button" className={styles.primary} onClick={act('add')}>
              Add agent
            </button>
          </footer>
        )
      return (
        <footer className={styles.footer}>
          <p className={styles.note}>
            {TRIAL_DAYS}-day free trial, counted from the day the agent is ready. We remind you 3 days before it ends; cancel any time
            until then.
          </p>
          <button type="button" className={styles.primary} onClick={act('trial')}>
            Start free trial
          </button>
        </footer>
      )
    case 'trial':
      return (
        <footer className={styles.footer}>
          <p className={styles.note}>
            Trial ends on {s.endsOn}. Reminder on {s.reminderOn}. First charge of {priceInclVat(agent)} on {s.firstCharge} unless you cancel; if you
            do, the agent keeps working until the end of the trial.
          </p>
          <button type="button" className={styles.secondary} onClick={act('cancel')}>
            Cancel trial
          </button>
        </footer>
      )
    case 'approval':
      return (
        <footer className={styles.footer}>
          <p className={styles.note}>
            {s.requestedBy} asked {s.approver} to approve this offer. Her approval holds until {s.validUntil} for this exact price and
            scope; any change asks her again.
          </p>
          <button type="button" className={styles.secondary} onClick={act('remind')}>
            Remind {s.approver.split(' ')[0]}
          </button>
        </footer>
      )
    case 'installed':
      return (
        <footer className={styles.footer}>
          <p className={styles.note}>Running since {s.since}. {agent.price === null ? 'Free, included in your plan.' : 'Billed monthly.'}</p>
          <button type="button" className={styles.secondary} onClick={act('settings')}>
            Agent settings
          </button>
        </footer>
      )
    case 'failed':
      return (
        <footer className={`${styles.footer} ${styles.failed}`} role="status">
          <p className={styles.note}>
            <strong>Not billed.</strong> The agent could not connect to your account on {s.since}. Nothing is charged until it works, and you
            can remove it without touching your other agents.
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={act('remove')}>
              Remove this agent
            </button>
            <button type="button" className={styles.primary} onClick={act('support')}>
              Contact support
            </button>
          </div>
        </footer>
      )
  }
}

/**
 * An add-on agent in the marketplace. The scope comes before the price: what
 * the agent does on its own, and what always waits for a person.
 */
export function AgentCard({ agent, onAction }: { agent: MarketAgent; onAction: (id: string, action: string) => void }) {
  const titleId = `agent-${agent.id}`
  return (
    <article aria-labelledby={titleId} className={styles.card} data-status={agent.status.kind}>
      <header className={styles.header}>
        <div className={styles.titles}>
          <h2 id={titleId} tabIndex={-1} className={styles.title}>
            {agent.name}
          </h2>
          <Rating rating={agent.rating} reviews={agent.reviews} />
        </div>
        <span className={styles.badge} data-status={agent.status.kind}>
          {STATUS_LABEL[agent.status.kind]}
        </span>
      </header>

      <p className={styles.summary}>{agent.summary}</p>

      <div className={styles.scope}>
        <section aria-labelledby={`${titleId}-alone`}>
          <h3 id={`${titleId}-alone`} className={styles.scopeTitle}>
            Does on its own
          </h3>
          <ul className={styles.list}>
            {agent.alone.map((item) => (
              <li key={item}>
                <span className={styles.iconAlone}>
                  <CheckIcon />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby={`${titleId}-waits`}>
          <h3 id={`${titleId}-waits`} className={styles.scopeTitle}>
            Always waits for a person
          </h3>
          <ul className={styles.list}>
            {agent.waits.map((item) => (
              <li key={item}>
                <span className={styles.iconWaits}>
                  <LockIcon />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className={styles.price}>
        {agent.price === null ? (
          <strong>Free</strong>
        ) : (
          <>
            <strong>{priceInclVat(agent)}</strong> per month, VAT included
          </>
        )}
      </p>

      <Footer agent={agent} onAction={onAction} />
    </article>
  )
}
