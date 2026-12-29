import { useMemo, useState, type CSSProperties } from 'react'
import { useElementHeight } from '../hooks/useElementHeight.ts'
import { fetchConversations, type DemoState } from '../data/api.ts'
import { flipsAt, rowStatus, type RowStatus } from '../data/status.ts'
import { HANDOFF_REASON_SHORT, type Conversation, type HandoffReason } from '../data/types.ts'
import { useRequest } from '../hooks/useRequest.ts'
import { useDetailFocus } from '../hooks/useDetailFocus.ts'
import { SINGLE_PANE, useMediaQuery } from '../hooks/useMediaQuery.ts'
import { useConsoleState } from '../state/console.ts'
import { ConversationDetail } from '../components/ConversationDetail.tsx'
import { ConversationList } from '../components/ConversationList.tsx'
import { DetailHeader } from '../components/DetailHeader.tsx'
import { ChatIcon, SearchIcon } from '../components/Icons.tsx'
import { EmptyState, ErrorState } from '../components/States.tsx'
import { ThresholdControl } from '../components/ThresholdControl.tsx'
import overview from './Overview.module.css'
import styles from './Conversations.module.css'

type Tab = 'decision' | 'with_person' | 'resolved' | 'all'

const TABS: [Tab, string][] = [
  ['decision', 'Needs your decision'],
  ['with_person', 'With a person'],
  ['resolved', 'Resolved by agent'],
  ['all', 'All'],
]

const PAGE = 50

/** Waiting conversations first (oldest first), then the most recent. */
const PRIORITY: Record<RowStatus, number> = { decision: 0, with_person: 1, resolved: 2, closed: 2, abandoned: 2 }
const lastActivity = (c: Conversation) => c.handoff?.at ?? c.startedAt
function byPriority(a: Conversation, b: Conversation) {
  const pa = PRIORITY[rowStatus(a)]
  const pb = PRIORITY[rowStatus(b)]
  if (pa !== pb) return pa - pb
  return pa < 2 ? lastActivity(a).localeCompare(lastActivity(b)) : lastActivity(b).localeCompare(lastActivity(a))
}

interface ConversationsProps {
  demo: DemoState
  selectedId?: string
  onSelect: (id?: string) => void
}

export function Conversations({ demo, selectedId, onSelect }: ConversationsProps) {
  const { load, retry } = useRequest(`conversations|${demo}`, (signal) => fetchConversations(demo, signal))
  const { decisions, decide, threshold, setThreshold } = useConsoleState()
  const [preview, setPreview] = useState(threshold)
  const [tab, setTab] = useState<Tab>('decision')
  const [query, setQuery] = useState('')
  const [reason, setReason] = useState<HandoffReason | 'all'>('all')
  const [shown, setShown] = useState(PAGE)
  // The detail panel sticks just under the toolbar, whatever height the filters take.
  const [toolbar, toolbarHeight] = useElementHeight<HTMLElement>()

  const all = useMemo(() => (load.status === 'ready' ? [...load.data].sort(byPriority) : []), [load])
  const q = query.trim().toLowerCase()
  const base = useMemo(
    () => all.filter((c) => (reason === 'all' || c.handoff?.reason === reason) && (!q || `${c.customer.name} ${c.topic} ${c.id}`.toLowerCase().includes(q))),
    [all, reason, q],
  )
  const inTab = (c: Conversation, t: Tab) => t === 'all' || rowStatus(c) === t
  const rows = base.filter((c) => inTab(c, tab))
  const hasFilters = !!q || reason !== 'all'
  const clearFilters = () => {
    setQuery('')
    setReason('all')
    setTab('all')
  }

  const toPerson = all.filter((c) => flipsAt(c, threshold, preview) === 'to_person').length
  const toAgent = all.filter((c) => flipsAt(c, threshold, preview) === 'to_agent').length
  const belowNow = all.filter((c) => c.confidence < threshold && (c.outcome === 'resolved_by_agent' || c.handoff?.reason === 'low_confidence')).length
  const selected = all.find((c) => c.id === selectedId)
  // After a decision, the next customer who still waits for one.
  const next = all.find((c) => rowStatus(c) === 'decision' && !decisions[c.id] && c.id !== selectedId)

  // Too narrow for two panes: the conversation replaces the list, which keeps its filters for the way back.
  const single = useMediaQuery(SINGLE_PANE)
  useDetailFocus(selected?.id, 'detail-title', single)

  const thresholdControl = (
    <ThresholdControl
      applied={threshold}
      preview={preview}
      onPreview={setPreview}
      onApply={() => setThreshold(preview)}
      toPerson={toPerson}
      toAgent={toAgent}
      belowNow={belowNow}
      total={all.length}
    />
  )
  const detail = selected && (
    <ConversationDetail
      key={selected.id}
      conversation={selected}
      decision={decisions[selected.id]}
      threshold={threshold}
      onDecide={(d) => decide(selected.id, d)}
      onClose={single ? undefined : () => onSelect(undefined)}
      next={next}
      onNext={onSelect}
    />
  )

  if (single && selected) {
    return (
      <>
        <DetailHeader screen="Conversations" back="All conversations" onBack={() => onSelect(undefined)} />
        {detail}
      </>
    )
  }

  return (
    <>
      <header ref={toolbar} className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Conversations</h1>
          <p className={overview.subtitle}>Every conversation the agent touched in the last 30 days. Start with the ones waiting for your decision.</p>
        </div>
        {/* The filters stay in the toolbar while the list scrolls. */}
        {load.status === 'ready' && all.length > 0 && (
          <section aria-label="Filters" className={styles.filters}>
            <div role="group" aria-label="Status" className={styles.tabs}>
              {TABS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={tab === id} onClick={() => (setTab(id), setShown(PAGE))} className={styles.tab}>
                  <span className="wl" data-label={label}>
                    {label}
                  </span>
                  <span className={styles.count}>{base.filter((c) => inTab(c, id) && !(id === 'decision' && decisions[c.id])).length.toLocaleString('en-GB')}</span>
                </button>
              ))}
            </div>
            <label className={styles.search}>
              <SearchIcon />
              <span className="visually-hidden">Search conversations</span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search customer, topic or ID" />
            </label>
            <label className={styles.select}>
              Reason
              <select value={reason} onChange={(e) => setReason(e.target.value as HandoffReason | 'all')}>
                <option value="all">All reasons</option>
                {(Object.keys(HANDOFF_REASON_SHORT) as HandoffReason[]).map((r) => (
                  <option key={r} value={r}>
                    {HANDOFF_REASON_SHORT[r]}
                  </option>
                ))}
              </select>
            </label>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className={styles.clear}>
                Clear filters
              </button>
            )}
          </section>
        )}
      </header>

      {load.status === 'error' && <ErrorState title="Conversations could not load" message={load.message} onRetry={retry} />}

      {load.status === 'loading' && (
        <div aria-busy="true" className={styles.skeletons}>
          <span className="visually-hidden" role="status">
            Loading conversations
          </span>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <div key={n} className={styles.skeletonRow}>
              <div className="skeleton" style={{ height: 14, width: '30%' }} />
              <div className="skeleton" style={{ height: 14, width: '18%' }} />
              <div className="skeleton" style={{ height: 14, width: '14%' }} />
            </div>
          ))}
        </div>
      )}

      {load.status === 'ready' && all.length === 0 && (
        <EmptyState icon={<ChatIcon size={32} />} title="No conversations yet">
          The agent has not answered any customer in the last 30 days. Conversations appear here as soon as a support inbox is connected.
        </EmptyState>
      )}

      {load.status === 'ready' && all.length > 0 && (
        <>
          {single ? (
            // The list is the task here; the rule behind it opens on demand.
            <details className={styles.fold}>
              <summary>
                Handover threshold <span className={styles.foldValue}>{preview}%</span>
              </summary>
              {thresholdControl}
            </details>
          ) : (
            thresholdControl
          )}

          <div className={styles.split} data-open={selected ? true : undefined} style={{ '--toolbar-height': `${toolbarHeight}px` } as CSSProperties}>
            <section aria-label="Conversation list" className={styles.list}>
              {rows.length === 0 ? (
                <div className={styles.noResults}>
                  <SearchIcon size={28} />
                  <strong>No conversation matches these filters</strong>
                  <span>Try another reason or a shorter search. Nothing is hidden from you: filters only narrow this list.</span>
                  <button type="button" onClick={clearFilters} className={styles.clear}>
                    Clear filters
                  </button>
                </div>
              ) : (
                <>
                  <ConversationList
                    rows={rows.slice(0, shown)}
                    selectedId={selectedId}
                    decisions={decisions}
                    applied={threshold}
                    preview={preview}
                    onOpen={onSelect}
                  />
                  <div className={styles.listFooter}>
                    <span className={styles.legend}>
                      <span aria-hidden="true" className={styles.legendMark} />
                      The mark on each bar is the {preview}% handover threshold.
                    </span>
                    {rows.length > shown && (
                      <button type="button" onClick={() => setShown((n) => n + PAGE)} className={styles.clear}>
                        Show {Math.min(PAGE, rows.length - shown)} more of {(rows.length - shown).toLocaleString('en-GB')}
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>

            {detail}
          </div>
        </>
      )}
    </>
  )
}
