import type { ReactNode } from 'react'
import { CONVERSATIONS, NOW } from '../data/generate.ts'
import { BookIcon, SlidersIcon } from '../components/Icons.tsx'
import { Card } from '../components/Card.tsx'
import overview from './Overview.module.css'
import styles from './OutOfScope.module.css'

/**
 * Screens the menu names but this prototype leaves out on purpose. Each says
 * so plainly, then shows the one thing from it that matters to supervision.
 */

function OutOfScope({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby="oos-title" className={styles.notice}>
      <span className={styles.icon}>{icon}</span>
      <div className={styles.text}>
        <h2 id="oos-title" className={styles.title}>
          Not part of this prototype
        </h2>
        <p>{children}</p>
      </div>
    </section>
  )
}

/** Topics with no article, from conversations handed over for that reason in the last 30 days. */
function knowledgeGaps() {
  const since = new Date(NOW).setUTCHours(0, 0, 0, 0) - 29 * 86_400_000
  const groups = new Map<string, { count: number; latest: (typeof CONVERSATIONS)[number] }>()
  for (const c of CONVERSATIONS) {
    if (c.handoff?.reason !== 'missing_article' || Date.parse(c.startedAt) < since) continue
    const g = groups.get(c.topic)
    if (!g) groups.set(c.topic, { count: 1, latest: c })
    else {
      g.count++
      if (c.startedAt > g.latest.startedAt) g.latest = c
    }
  }
  return [...groups].map(([topic, g]) => ({ topic, ...g })).sort((a, b) => b.count - a.count)
}

export function KnowledgeBase() {
  const gaps = knowledgeGaps()
  return (
    <>
      <header className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Knowledge base</h1>
          <p className={overview.subtitle}>The articles the agent reads before it answers a customer.</p>
        </div>
      </header>
      <OutOfScope icon={<BookIcon />}>
        In the full product, this is where the support team writes and updates articles: refund policy, VAT rules, bank connections. This prototype is about
        supervising the agent, so the editor is left out on purpose.
      </OutOfScope>
      <Card
        title="What the agent could not find"
        description="Topics with no article, found in conversations handed to a person over the last 30 days. Writing one of these is the fastest way to give the agent more room."
      >
        <ul className={styles.gaps}>
          {gaps.map((g) => (
            <li key={g.topic} className={styles.gap}>
              <div className={styles.gapText}>
                <span className={styles.gapTopic}>{g.topic}</span>
                <span className={styles.gapExample}>Latest: {g.latest.customer.name}</span>
              </div>
              <a href={`#/conversations/${g.latest.id}`} className={styles.gapLink}>
                {g.count} conversations
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

export function AgentSettings({ threshold }: { threshold: number }) {
  const rules = [
    ['Handover threshold', `Below ${threshold}% confidence, the agent stops and a person decides. Adjust it from Conversations, with a preview of its effect.`],
    ['Refunds', 'The agent refunds on its own up to 30 days after payment. Beyond that, it drafts an offer and hands over.'],
    ['Invoice disputes', 'Always handed to a person. The agent may draft a reply but never sends it.'],
  ]
  return (
    <>
      <header className={overview.header}>
        <div className={overview.titles}>
          <h1 className={overview.title}>Agent settings</h1>
          <p className={overview.subtitle}>The limits the team sets for what the agent may do alone.</p>
        </div>
      </header>
      <OutOfScope icon={<SlidersIcon />}>
        In the full product, the team edits the agent’s policy here: tone, channels, what it may promise. This prototype shows only the rules that decide
        when a person steps in.
      </OutOfScope>
      <Card title="Rules in force">
        <dl className={styles.rules}>
          {rules.map(([name, text]) => (
            <div key={name} className={styles.rule}>
              <dt className={styles.gapTopic}>{name}</dt>
              <dd className={styles.gapExample}>{text}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}
