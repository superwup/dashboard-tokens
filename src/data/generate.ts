import type { Conversation, Customer, HandoffReason, Outcome } from './types.ts'

/**
 * Fictional data for Comptoir, an invoicing tool for small businesses.
 * Generated from a fixed seed so every visitor sees the same numbers.
 */

/** The demo's "now". Fixed so the story stays the same over time. */
export const NOW = new Date('2026-12-03T17:00:00Z')
const DAY = 86_400_000
export const HISTORY_DAYS = 180

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261203)
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]
const between = (min: number, max: number) => min + rand() * (max - min)

const TRADES = ['Boulangerie', 'Studio', 'Maison', 'Atelier', 'Librairie', 'Ferme', 'Cabinet', 'Épicerie', 'Agence', 'Fromagerie', 'Café', 'Galerie']
const NAMES = ['Ardent', 'Kalé', 'Verdier', 'Nomade', 'du Ruisseau', 'Lumière', 'des Tilleuls', 'Morel', 'Saint-Roch', 'Belle Ourse', 'Garance', 'Roussel', 'du Port', 'Azur', 'Fauve', 'Clément']

const CUSTOMERS: Customer[] = Array.from({ length: 90 }, () => {
  const plan = pick(['Starter', 'Starter', 'Team', 'Team', 'Business'] as const)
  const seats = plan === 'Starter' ? 1 : plan === 'Team' ? 2 + Math.floor(rand() * 8) : 10 + Math.floor(rand() * 30)
  return { name: `${pick(TRADES)} ${pick(NAMES)}`, plan, seats }
})

const RESOLVED_TOPICS = [
  'How to add a logo to invoices',
  'Change the invoice numbering format',
  'Send a quote as an invoice',
  'Add a second user to the account',
  'Download last month’s invoices',
  'Set up automatic payment reminders',
  'Change the currency of a client',
  'Update the billing address',
  'Mark an invoice as paid',
  'Connect a bank account',
]

const HANDOFF_TOPICS: Record<HandoffReason, string[]> = {
  refund_over_limit: ['Refund of an annual plan after 40 days', 'Refund for unused seats', 'Refund after a downgrade'],
  low_confidence: ['Payment reminder sent to the wrong contact', 'Invoice totals differ from the export', 'Credit note does not cancel the invoice'],
  customer_request: ['Export of all invoices for an audit', 'Closing the account', 'Question about a contract clause'],
  missing_article: ['VAT number rejected on invoice', 'E-invoicing format for a public client', 'Reverse charge for a client abroad'],
  invoice_dispute: ['Duplicate charge in November', 'Charged after cancelling', 'Wrong number of seats billed'],
}

const REASON_WEIGHTS: [HandoffReason, number][] = [
  ['refund_over_limit', 31],
  ['low_confidence', 24],
  ['customer_request', 19],
  ['missing_article', 16],
  ['invoice_dispute', 10],
]

function pickReason(): HandoffReason {
  let r = rand() * 100
  for (const [reason, weight] of REASON_WEIGHTS) {
    if ((r -= weight) < 0) return reason
  }
  return 'low_confidence'
}

function confidenceFor(outcome: Outcome, reason?: HandoffReason) {
  if (outcome === 'resolved_by_agent') return Math.round(between(72, 98))
  if (outcome === 'abandoned') return Math.round(between(40, 90))
  if (reason === 'low_confidence') return Math.round(between(18, 45))
  if (reason === 'customer_request') return Math.round(between(60, 95))
  return Math.round(between(30, 75))
}

function generate(): Conversation[] {
  const list: Conversation[] = []
  let seq = 10000
  for (let d = HISTORY_DAYS - 1; d >= 0; d--) {
    const dayStart = new Date(NOW.getTime() - d * DAY)
    dayStart.setUTCHours(0, 0, 0, 0)
    const weekday = dayStart.getUTCDay()
    const weekend = weekday === 0 || weekday === 6
    // 0 = oldest day, 1 = today: the agent improves and volume grows over time.
    const progress = 1 - d / HISTORY_DAYS
    const volume = Math.round((weekend ? 55 : 115) * (0.8 + 0.3 * progress) * between(0.9, 1.1))
    const handoffRate = 0.31 - 0.11 * progress
    const abandonRate = 0.07 - 0.02 * progress
    const isToday = d === 0
    const dayLength = isToday ? NOW.getTime() - dayStart.getTime() : DAY

    for (let i = 0; i < (isToday ? Math.round(volume * 0.7) : volume); i++) {
      const started = new Date(dayStart.getTime() + rand() * dayLength)
      const roll = rand()
      const outcome: Outcome = roll < handoffRate ? 'handed_off' : roll < handoffRate + abandonRate ? 'abandoned' : 'resolved_by_agent'
      const reason = outcome === 'handed_off' ? pickReason() : undefined
      const minutesSinceStart = (NOW.getTime() - started.getTime()) / 60000
      const conversation: Conversation = {
        id: `C-${seq++}`,
        customer: pick(CUSTOMERS),
        topic: reason ? pick(HANDOFF_TOPICS[reason]) : pick(RESOLVED_TOPICS),
        channel: rand() < 0.75 ? 'chat' : 'email',
        startedAt: started.toISOString(),
        outcome,
        confidence: confidenceFor(outcome, reason),
        firstReplySeconds: Math.round(between(4, 22 - 10 * progress)),
      }
      if (outcome !== 'abandoned' && rand() < 0.62) {
        conversation.rating = Math.min(5, Math.max(1, Math.round(between(3.2 + 0.6 * progress, 5.4))))
      }
      if (reason) {
        const handedAt = new Date(started.getTime() + between(1, 4) * 60000)
        conversation.handoff = {
          reason,
          at: handedAt.toISOString(),
          status: minutesSinceStart < 180 ? 'in_progress' : 'closed',
        }
      }
      list.push(conversation)
    }
  }
  // The most recent hand-offs are still waiting for a person, spread over the last two hours.
  const handoffs = list.filter((c) => c.handoff)
  let minutesAgo = 2
  for (const c of handoffs.slice(-WAITING_COUNT).reverse()) {
    const at = new Date(NOW.getTime() - minutesAgo * 60000)
    c.handoff = { ...c.handoff!, at: at.toISOString(), status: 'waiting' }
    c.startedAt = new Date(at.getTime() - between(1, 4) * 60000).toISOString()
    minutesAgo += Math.round(between(3, 13))
  }
  return list.sort((a, b) => a.startedAt.localeCompare(b.startedAt))
}

const WAITING_COUNT = 14

export const CONVERSATIONS: Conversation[] = generate()
