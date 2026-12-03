import { useState, type ReactNode } from 'react'
import type { DemoState } from '../data/api.ts'
import type { Period } from '../data/types.ts'
import { useOverview } from '../hooks/useOverview.ts'
import { Card } from '../components/Card.tsx'
import { HandoffQueue } from '../components/HandoffQueue.tsx'
import { KpiCard, KpiSkeleton } from '../components/KpiCard.tsx'
import { OutcomeChart, OutcomeLegend } from '../components/OutcomeChart.tsx'
import { ReasonList } from '../components/ReasonList.tsx'
import { EmptyState, ErrorState } from '../components/States.tsx'
import { ChatIcon } from '../components/Icons.tsx'
import { PeriodPicker } from '../components/HeaderControls.tsx'
import styles from './Overview.module.css'

interface OverviewProps {
  demo: DemoState
  headerExtra: ReactNode
}

export function Overview({ demo, headerExtra }: OverviewProps) {
  const [period, setPeriod] = useState<Period>('30d')
  const { load, retry } = useOverview(period, demo)

  return (
    <>
      <header className={styles.header}>
        <div className={styles.titles}>
          <h1 className={styles.title}>Overview</h1>
          <p className={styles.subtitle}>How the AI agent handled customer support for Comptoir, and where people stepped in.</p>
        </div>
        <div className={styles.controls}>
          <PeriodPicker value={period} onChange={setPeriod} />
          {headerExtra}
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
          Once the agent answers its first customer, resolution rates and hand-offs will show up here. Connect a support inbox to start.
        </EmptyState>
      )}

      {load.status === 'ready' && load.data.total > 0 && (
        <div className={styles.stack}>
          <dl aria-label="Key indicators" className={styles.kpis}>
            {load.data.kpis.map((k) => (
              <KpiCard key={k.id} kpi={k} />
            ))}
          </dl>

          <div className={styles.row}>
            <Card title="Who closed each conversation" aside={<OutcomeLegend />} className={styles.wide}>
              <OutcomeChart buckets={load.data.buckets} unit={period === "90d" ? "week" : "day"} />
            </Card>
            <Card title="Why the agent handed over" description="Share of handed-off conversations" className={styles.narrow}>
              <ReasonList reasons={load.data.reasons} />
            </Card>
          </div>

          <Card
            title="Waiting for a human"
            description="Oldest first. Confidence shows how sure the agent was before it handed over."
            action={
              <a href="#/conversations" className={styles.seeAll}>
                See all {load.data.queueCount} in Conversations
              </a>
            }
          >
            <HandoffQueue queue={load.data.queue} />
          </Card>
        </div>
      )}
    </>
  )
}
