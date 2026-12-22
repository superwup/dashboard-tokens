import { useId, useState } from 'react'
import { MIN_REVIEWS_TO_RATE, TRIAL_DAYS, isOwned, priceLabel, type MarketAgent } from '../data/marketplace.ts'
import { CheckIcon, LockIcon, ShieldIcon } from './Icons.tsx'
import styles from './CatalogueCard.module.css'

const OWNED_LABEL = { trial: 'In trial', approval: 'Waiting for approval', failed: 'Activation failed', installed: 'Installed' } as const

interface Props {
  agent: MarketAgent
  selected: boolean
  onToggle: (id: string) => void
}

/**
 * An agent in the catalogue: what it is for, the one rule to know, price and
 * rating at a glance. “What it does” opens the full scope in place.
 */
export function CatalogueCard({ agent, selected, onToggle }: Props) {
  const [open, setOpen] = useState(false)
  const scopeId = useId()
  const owned = isOwned(agent)
  const rated = agent.reviews >= MIN_REVIEWS_TO_RATE

  return (
    <article className={styles.card} aria-label={agent.name}>
      <div className={styles.top}>
        <span className={styles.mono} data-need={agent.need} aria-hidden="true">
          {agent.mono}
        </span>
        <div className={styles.titles}>
          <h3 className={styles.name}>{agent.name}</h3>
          <p className={styles.meta}>
            {agent.publisher} · {agent.category}
          </p>
        </div>
        <p className={styles.price}>
          <strong>{priceLabel(agent)}</strong>
          {agent.price !== null && <span>excl. VAT</span>}
        </p>
      </div>

      <p className={styles.summary}>{agent.summary}</p>

      <ul className={styles.facts}>
        <li>
          <span className={styles.iconSafe}>
            <ShieldIcon />
          </span>
          {agent.safeguard}
        </li>
        <li>
          <span className={styles.iconPlain}>
            <CheckIcon />
          </span>
          {agent.price === null ? 'Free · included in your plan' : `${TRIAL_DAYS}-day free trial, from the day it is ready`}
        </li>
      </ul>

      {open && (
        <div id={scopeId} className={styles.scope}>
          <div>
            <h4>Does on its own</h4>
            <ul>
              {agent.alone.map((t) => (
                <li key={t}>
                  <span className={styles.iconAlone}>
                    <CheckIcon />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Always waits for a person</h4>
            <ul>
              {agent.waits.map((t) => (
                <li key={t}>
                  <span className={styles.iconWaits}>
                    <LockIcon />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className={styles.bottom}>
        <p className={styles.rating}>
          {rated ? (
            <>
              <span aria-hidden="true">★</span> <strong>{agent.rating.toFixed(1)}</strong>
              <span className="visually-hidden"> out of 5,</span> ({agent.reviews})
            </>
          ) : (
            <>
              <span className={styles.new}>New</span> {agent.reviews} reviews, too few to rate
            </>
          )}
        </p>
        <button type="button" className={styles.link} aria-expanded={open} aria-controls={scopeId} onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide scope' : 'What it does'}
        </button>
        {owned ? (
          <button
            type="button"
            className={styles.owned}
            data-status={agent.status.kind}
            onClick={() => {
              const title = document.getElementById(`agent-${agent.id}`)
              title?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              // Focus follows, so keyboard and screen reader users land on the same card.
              title?.focus({ preventScroll: true })
            }}
          >
            {OWNED_LABEL[agent.status.kind as keyof typeof OWNED_LABEL]}
            <span className="visually-hidden">, see it in Your agents</span>
          </button>
        ) : (
          <button type="button" className={selected ? styles.added : styles.add} aria-pressed={selected} onClick={() => onToggle(agent.id)}>
            {selected ? (
              <>
                <CheckIcon /> Added
              </>
            ) : (
              '+ Add'
            )}
          </button>
        )}
      </div>
    </article>
  )
}
