import { useState } from 'react'
import type { DemoState } from '../data/api.ts'
import { PERIOD_DAYS, type Period } from '../data/types.ts'
import { fetchOverview } from '../data/api.ts'
import { canShowWeeks, defaultGranularity, formatDay, lastDays, rangeDays, type DayRange, type Granularity } from '../data/metrics.ts'
import { DateRangePicker } from '../components/DateRangePicker.tsx'
import { useRequest } from '../hooks/useRequest.ts'
import { Card } from '../components/Card.tsx'
import { HandoffQueue } from '../components/HandoffQueue.tsx'
import { KpiCard, KpiSkeleton } from '../components/KpiCard.tsx'
import { OutcomeChart, OutcomeLegend } from '../components/OutcomeChart.tsx'
import { ReasonList } from '../components/ReasonList.tsx'
import { EmptyState, ErrorState } from '../components/States.tsx'
import { ChatIcon } from '../components/Icons.tsx'
import { PeriodPicker } from '../components/HeaderControls.tsx'
import { useConsoleState } from '../state/console.ts'
import styles from './Overview.module.css'

interface OverviewProps {
  demo: DemoState
}

export function Overview({ demo }: OverviewProps) {
  // A shortcut (7, 30 or 90 days) or a custom range; null means custom.
  const [period, setPeriod] = useState<Period | null>('30d')
  const [range, setRange] = useState<DayRange>(lastDays(30))
  // Bars per day or per week: automatic until the person picks one.
  const [chosen, setChosen] = useState<Granularity | null>(null)
  const granularity = !canShowWeeks(range) ? 'day' : (chosen ?? defaultGranularity(range))
  const days = rangeDays(range)

  const pickPeriod = (p: Period) => {
    setPeriod(p)
    setRange(lastDays(PERIOD_DAYS[p]))
    setChosen(null)
  }
  const pickRange = (r: DayRange) => {
    setPeriod(null)
    setRange(r)
    setChosen(null)
  }

  const key = `${range.from}-${range.to}|${granularity}|${demo}`
  const { decisions } = useConsoleState()
  const { load, retry } = useRequest(key, (signal) => fetchOverview(range, granularity, demo, signal))
  const note =
    `${period ? '' : 'Custom range · '}${formatDay(range.from)} to ${formatDay(range.to)} · ` +
    `${period ? `compared with the previous ${days} days` : `${days} ${days === 1 ? 'day' : 'days'} · compared with the ${days} days before`}`

  const queue = load.status === 'ready' ? load.data.queue : []
  const toDecide = queue.filter((c) => c.handoff?.status === 'waiting' && !decisions[c.id]).length
  const inProgress = queue.filter((c) => c.handoff?.status === 'with_person').length
  const queueNote =
    `${toDecide === 0 ? 'Nothing needs your decision' : `${toDecide} ${toDecide === 1 ? 'needs' : 'need'} your decision`}` +
    `${inProgress ? `, ${inProgress} already with a colleague` : ''}. Oldest first.`

  return (
    <>
      <header className={styles.header}>
        <div className={styles.titles}>
          <h1 className={styles.title}>Overview</h1>
          <p className={styles.subtitle}>How the AI agent handled customer support for Comptoir, and where people stepped in.</p>
          <p className={styles.subtitle}>{note}</p>
        </div>
        <div className={styles.controls}>
          <PeriodPicker value={period} onChange={pickPeriod} />
          <DateRangePicker value={range} custom={period === null} onChange={pickRange} />
        </div>
      </header>

      {load.status === 'error' && <ErrorState title="Metrics could not load" message={load.message} onRetry={retry} />}

      {load.status === 'loading' && (
        <div aria-busy="true" className={styles.stack}>
          <span className="visually-hidden" role="status">
            Loading metrics
          </span>
          <div className={styles.kpis}>
            {[1, 2, 3, 4, 5].map((n) => (
              <KpiSkeleton key={n} />
            ))}
          </div>
          <div className="skeleton" style={{ height: 300 }} />
        </div>
      )}

      {load.status === 'ready' && load.data.total === 0 && (
        <EmptyState
          icon={<ChatIcon size={32} />}
          title="No conversations yet"
          action={
            <a href="#/" className={styles.primary}>
              Connect an inbox
            </a>
          }
        >
          Once the agent answers its first customer, resolution rates and handovers will show up here. Connect a support inbox to start.
        </EmptyState>
      )}

      {load.status === 'ready' && load.data.total > 0 && (
        <div className={styles.stack}>
          <dl aria-label="Key indicators" className={styles.kpis}>
            {load.data.kpis.map((k) => (
              <KpiCard key={k.id} kpi={k} />
            ))}
          </dl>

          {/* Before the trends: what a person can act on now. */}
          <Card
            title="Waiting for a person"
            description={queueNote}
            action={
              <a href="#/conversations" className={styles.seeAll}>
                Open in Conversations
              </a>
            }
          >
            <HandoffQueue queue={queue} />
          </Card>

          <div className={styles.row}>
            <Card
              title="Who closed each conversation"
              aside={
                <>
                  <div role="group" aria-label="One bar per" className={styles.granularity}>
                    <span className={styles.subtitle}>One bar per</span>
                    <div className={styles.miniSeg}>
                      {(['day', 'week'] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={granularity === g}
                          disabled={g === 'week' && !canShowWeeks(range)}
                          title={g === 'week' && !canShowWeeks(range) ? 'Choose at least 14 days to group by week' : undefined}
                          onClick={() => setChosen(g)}
                        >
                          <span className="wl" data-label={g === 'day' ? 'Day' : 'Week'}>
                            {g === 'day' ? 'Day' : 'Week'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <OutcomeLegend />
                </>
              }
              className={styles.wide}
            >
              <OutcomeChart buckets={load.data.buckets} unit={granularity} />
            </Card>
            <Card title="Why the agent handed over" description="Share of conversations handed over" className={styles.narrow}>
              <ReasonList reasons={load.data.reasons} />
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
