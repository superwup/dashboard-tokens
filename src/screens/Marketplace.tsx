import { useState } from 'react'
import { fetchScreen, type DemoState } from '../data/api.ts'
import { MARKET_AGENTS, type MarketAgent } from '../data/marketplace.ts'
import { useRequest } from '../hooks/useRequest.ts'
import { AgentCard } from '../components/AgentCard.tsx'
import { EmptyState, ErrorState, ListSkeleton } from '../components/States.tsx'
import { StoreIcon } from '../components/Icons.tsx'
import overview from './Overview.module.css'
import styles from './Marketplace.module.css'

/**
 * Add-on agents for the workspace. Each card says what the agent may do on its
 * own and what always waits for a person, so the scope is known before the price.
 */

const CONFIRM: Record<string, (a: MarketAgent) => string> = {
  trial: (a) => `${a.name}: trial requested. It starts once the agent is ready.`,
  cancel: (a) =>
    a.status.kind === 'trial'
      ? `${a.name}: trial cancelled. It keeps working until ${a.status.endsOn}, and nothing will be charged.`
      : `${a.name}: trial cancelled. Nothing will be charged.`,
  remind: (a) => (a.status.kind === 'approval' ? `Reminder sent to ${a.status.approver}.` : 'Reminder sent.'),
  remove: (a) => `${a.name} removed. Your other agents are unchanged.`,
  support: () => 'Support has the activation log and will reply within one working day.',
}

export function Marketplace({ demo }: { demo: DemoState }) {
  const { load, retry } = useRequest(`marketplace|${demo}`, (signal) =>
    fetchScreen(MARKET_AGENTS, [] as MarketAgent[], demo, 'catalogue service', signal),
  )
  const [message, setMessage] = useState('')

  const onAction = (id: string, action: string) => {
    const agent = MARKET_AGENTS.find((a) => a.id === id)
    if (agent) setMessage(CONFIRM[action]?.(agent) ?? '')
  }

  return (
    <>
      <header className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Marketplace</h1>
          <p className={overview.subtitle}>
            Add-on agents for Comptoir. Each one shows what it may do on its own and what always waits for a person.
          </p>
        </div>
      </header>

      <p role="status" className={message ? styles.toast : 'visually-hidden'}>
        {message}
      </p>

      {load.status === 'loading' && <ListSkeleton label="Loading the catalogue" rows={6} />}
      {load.status === 'error' && <ErrorState title="The marketplace could not load" message={load.message} onRetry={retry} />}
      {load.status === 'ready' && load.data.length === 0 && (
        <EmptyState icon={<StoreIcon />} title="No add-on agents yet">
          The catalogue is empty for your region. Your current agents keep working; new ones will appear here.
        </EmptyState>
      )}
      {load.status === 'ready' && load.data.length > 0 && (
        <div className={styles.grid}>
          {load.data.map((agent) => (
            <AgentCard key={agent.id} agent={agent} onAction={onAction} />
          ))}
        </div>
      )}
    </>
  )
}
