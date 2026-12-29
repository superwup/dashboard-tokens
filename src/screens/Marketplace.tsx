import { useMemo, useState } from 'react'
import { fetchScreen, type DemoState } from '../data/api.ts'
import { MARKET_AGENTS, MIN_REVIEWS_TO_RATE, NEEDS, isOwned, type AgentAction, type MarketAgent, type NeedId } from '../data/marketplace.ts'
import { useRequest } from '../hooks/useRequest.ts'
import { AgentCard } from '../components/AgentCard.tsx'
import { CatalogueCard } from '../components/CatalogueCard.tsx'
import { EmptyState, ErrorState, ListSkeleton } from '../components/States.tsx'
import { SearchIcon, StoreIcon } from '../components/Icons.tsx'
import overview from './Overview.module.css'
import styles from './Marketplace.module.css'

/**
 * Add-on agents for the workspace. Browse by need, search, filter and sort the
 * catalogue, select agents to try, and follow the ones you already have.
 * Each agent states what it may do on its own and what always waits for a person.
 */

type PriceFilter = 'all' | 'free' | 'paid'
type Sort = 'recommended' | 'rating' | 'price'

const PRICE_TABS: { id: PriceFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
]

const CONFIRM: Record<Exclude<AgentAction, 'settings'>, (a: MarketAgent) => string> = {
  trial: (a) => `${a.name}: trial requested. It starts once the agent is ready.`,
  add: (a) => `${a.name} added. It starts once an admin confirms.`,
  cancel: (a) =>
    a.status.kind === 'trial'
      ? `${a.name}: trial cancelled. It keeps working until ${a.status.endsOn}, and nothing will be charged.`
      : `${a.name}: trial cancelled. Nothing will be charged.`,
  remind: (a) => (a.status.kind === 'approval' ? `Reminder sent to ${a.status.approver}.` : 'Reminder sent.'),
  remove: (a) => `${a.name} removed. Your other agents are unchanged.`,
  support: () => 'Support has the activation log and will reply within one working day.',
}

const matches = (a: MarketAgent, q: string) =>
  !q || [a.name, a.summary, a.publisher, a.category, a.safeguard].some((t) => t.toLowerCase().includes(q))

function sortAgents(list: MarketAgent[], sort: Sort) {
  const s = [...list]
  if (sort === 'price') return s.sort((a, b) => (a.price ?? 0) - (b.price ?? 0) || a.name.localeCompare(b.name))
  // An agent is ranked by its rating only from 10 reviews; the others come after, marked New.
  const rated = (a: MarketAgent) => (a.reviews >= MIN_REVIEWS_TO_RATE ? 1 : 0)
  if (sort === 'rating') return s.sort((a, b) => rated(b) - rated(a) || b.rating - a.rating)
  return s.sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || rated(b) - rated(a) || b.reviews - a.reviews)
}

export function Marketplace({ demo }: { demo: DemoState }) {
  const { load, retry } = useRequest(`marketplace|${demo}`, (signal) =>
    fetchScreen(MARKET_AGENTS, [] as MarketAgent[], demo, 'catalogue service', signal),
  )
  return (
    <>
      <header className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Marketplace</h1>
          <p className={overview.subtitle}>Add agents to your workspace. Each one shows what it may do on its own and what always waits for a person.</p>
        </div>
      </header>
      {load.status === 'loading' && <ListSkeleton label="Loading the catalogue" rows={6} />}
      {load.status === 'error' && <ErrorState title="The marketplace could not load" message={load.message} onRetry={retry} />}
      {load.status === 'ready' && load.data.length === 0 && (
        <EmptyState icon={<StoreIcon />} title="No add-on agents yet">
          The catalogue is empty for your region. Your current agents keep working; new ones will appear here.
        </EmptyState>
      )}
      {load.status === 'ready' && load.data.length > 0 && <Catalogue agents={load.data} />}
    </>
  )
}

function Catalogue({ agents }: { agents: MarketAgent[] }) {
  const [query, setQuery] = useState('')
  const [need, setNeed] = useState<NeedId | null>(null)
  const [price, setPrice] = useState<PriceFilter>('all')
  const [sort, setSort] = useState<Sort>('recommended')
  const [selection, setSelection] = useState<string[]>([])
  const [message, setMessage] = useState('')

  const q = query.trim().toLowerCase()
  const base = useMemo(() => agents.filter((a) => matches(a, q) && (!need || a.need === need)), [agents, q, need])
  const inPrice = (a: MarketAgent, p: PriceFilter) => p === 'all' || (p === 'free' ? a.price === null : a.price !== null)
  const shown = sortAgents(
    base.filter((a) => inPrice(a, price)),
    sort,
  )
  const featured = agents.filter((a) => a.featured)
  const owned = agents.filter(isOwned)
  const filtering = !!q || !!need || price !== 'all'
  // The picks are already on screen just above: the list below goes on from there.
  const listed = filtering ? shown : shown.filter((a) => !a.featured)
  const failed = owned.filter((a) => a.status.kind === 'failed')
  const approvals = owned.filter((a) => a.status.kind === 'approval')
  const attention = [
    ...failed.map((a) => `${a.name} could not be activated`),
    ...approvals.map((a) => `${a.name} waits for approval`),
  ]

  const toggle = (id: string) => setSelection((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const chosen = agents.filter((a) => selection.includes(a.id))
  const paidChosen = chosen.filter((a) => a.price !== null)
  const monthly = paidChosen.reduce((sum, a) => sum + (a.price ?? 0), 0)
  const onAction = (id: string, action: AgentAction) => {
    if (action === 'settings') {
      window.location.hash = '#/settings'
      return
    }
    const agent = agents.find((a) => a.id === id)
    if (agent) setMessage(CONFIRM[action](agent))
  }
  const clear = () => {
    setQuery('')
    setNeed(null)
    setPrice('all')
  }

  return (
    <div className={styles.page}>
      <label className={styles.search}>
        <SearchIcon />
        <span className="visually-hidden">Search agents</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or by task" />
      </label>

      {attention.length > 0 && !filtering && (
        <button
          type="button"
          className={styles.attention}
          onClick={() => {
            const title = document.getElementById(`agent-${(failed[0] ?? approvals[0]).id}`)
            title?.scrollIntoView({ block: 'center' })
            title?.focus({ preventScroll: true })
          }}
        >
          <span>
            <strong>
              {attention.length} of your {owned.length} agents {attention.length === 1 ? 'needs' : 'need'} attention.
            </strong>{' '}
            {attention.join('; ')}.
          </span>
          <span className={styles.attentionGo}>See your agents</span>
        </button>
      )}

      <section aria-labelledby="mk-needs">
        <h2 id="mk-needs" className={styles.h2}>
          Shop by need
        </h2>
        <div className={styles.needs}>
          {NEEDS.map((n) => {
            const list = agents.filter((a) => a.need === n.id)
            return (
              <button key={n.id} type="button" className={styles.need} aria-pressed={need === n.id} onClick={() => setNeed((c) => (c === n.id ? null : n.id))}>
                <span className={styles.needTitle}>{n.title}</span>
                <span className={styles.needDesc}>{n.desc}</span>
                <span className={styles.needFoot}>
                  <span className={styles.monos} aria-hidden="true">
                    {list.map((a) => (
                      <span key={a.id} data-need={n.id}>
                        {a.mono}
                      </span>
                    ))}
                  </span>
                  {list.length} agents
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {!filtering && (
        <section aria-labelledby="mk-picked">
          <div className={styles.bar}>
            <h2 id="mk-picked" className={styles.h2}>
              Picked for invoicing teams
            </h2>
            <span className={styles.tag}>Editorial selection</span>
          </div>
          <div className={styles.grid}>
            {featured.map((a) => (
              <CatalogueCard key={a.id} agent={a} selected={selection.includes(a.id)} onToggle={toggle} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="mk-all">
        <div className={styles.bar}>
          <h2 id="mk-all" className={styles.h2}>
            {need ? NEEDS.find((n) => n.id === need)?.title : filtering ? 'All agents' : 'More agents'}
          </h2>
          <span className={styles.count}>
            {filtering ? `Showing ${shown.length} of ${agents.length}` : `${listed.length} more, ${agents.length} in all`}
          </span>
        </div>
        <div className={styles.tools}>
          <div className={styles.seg} role="group" aria-label="Price">
            {PRICE_TABS.map((t) => (
              <button key={t.id} type="button" aria-pressed={price === t.id} onClick={() => setPrice(t.id)}>
                {t.label} <span>{base.filter((a) => inPrice(a, t.id)).length}</span>
              </button>
            ))}
          </div>
          <label className={styles.select}>
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="recommended">Recommended</option>
              <option value="rating">Best rated (10 reviews or more)</option>
              <option value="price">Price, lowest first</option>
            </select>
          </label>
          {filtering && (
            <button type="button" className={styles.clear} onClick={clear}>
              Clear search and filters
            </button>
          )}
        </div>
        {listed.length > 0 ? (
          <div className={styles.grid}>
            {listed.map((a) => (
              <CatalogueCard key={a.id} agent={a} selected={selection.includes(a.id)} onToggle={toggle} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<SearchIcon size={28} />}
            title={q ? `No agent matches “${query.trim()}”` : 'No agent matches these filters'}
            action={
              <button type="button" className={styles.clear} onClick={clear}>
                Clear search and filters
              </button>
            }
          >
            Try a task rather than a name, such as “bank” or “VAT”, or remove a filter.
          </EmptyState>
        )}
      </section>

      <section aria-labelledby="mk-yours">
        <div className={styles.bar}>
          <h2 id="mk-yours" className={styles.h2}>
            Your agents
          </h2>
          <span className={styles.count}>{owned.length} in this workspace</span>
        </div>
        <div className={styles.grid}>
          {owned.map((a) => (
            <AgentCard key={a.id} agent={a} onAction={onAction} />
          ))}
        </div>
      </section>

      {/* Feedback and selection stay in view: the action that triggers them can be anywhere on the page. */}
      <div className={styles.dock}>
        <div role="status">
          {message && (
            <p className={styles.toast}>
              {message}
              <button type="button" onClick={() => setMessage('')} className={styles.dismiss}>
                Dismiss
              </button>
            </p>
          )}
        </div>
        {chosen.length > 0 && (
          <div className={styles.selection} role="region" aria-label="Your selection">
            <div>
              <strong>
                {chosen.length} {chosen.length === 1 ? 'agent' : 'agents'} selected
              </strong>
              <span>
                {paidChosen.length > 0
                  ? `€0 today · then €${monthly}/mo excl. VAT after the ${paidChosen.length > 1 ? 'trials' : 'trial'}`
                  : '€0 · free agents only'}
              </span>
            </div>
            <button type="button" className={styles.review} onClick={() => setMessage('This prototype stops before checkout. Nothing has been added or charged.')}>
              Review selection
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
