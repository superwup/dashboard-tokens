import type { Conversation, Customer, HandoffReason, Outcome } from './types.ts'

/**
 * Fictional data for Comptoir, an invoicing tool for small businesses.
 *
 * The headline figures come from the written story of the prototype
 * (30 days: 4,218 conversations, 71.4% resolved by the agent, and so on).
 * History is split into segments whose exact counts make every period, and
 * the period before it, land on those figures. Inside a segment, details are
 * drawn from a fixed seed so every visitor sees the same data.
 */

/** The demo's "now": Thursday 3 December 2026, late afternoon. */
export const NOW = new Date('2026-12-03T17:00:00Z')
const DAY = 86_400_000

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
const int = (min: number, max: number) => Math.floor(between(min, max + 1))

function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

/* Customers ------------------------------------------------------------ */

/** The customers named in the story; they are the ones on screen. */
export const STORY_CUSTOMERS = {
  ardent: { name: 'Boulangerie Ardent', plan: 'Team', seats: 6 },
  kale: { name: 'Studio Kalé', plan: 'Starter', seats: 1 },
  verdier: { name: 'Maison Verdier', plan: 'Business', seats: 24 },
  nomade: { name: 'Atelier Nomade', plan: 'Team', seats: 3 },
  ruisseau: { name: 'Ferme du Ruisseau', plan: 'Starter', seats: 1 },
  quaiOuest: { name: 'Brasserie Quai Ouest', plan: 'Team', seats: 8 },
  morel: { name: 'Cabinet Morel', plan: 'Business', seats: 12 },
  halles: { name: 'Librairie des Halles', plan: 'Starter', seats: 1 },
} satisfies Record<string, Customer>

const TRADES = ['Boulangerie', 'Studio', 'Maison', 'Épicerie', 'Agence', 'Fromagerie', 'Café', 'Galerie', 'Fleuriste']
const NAMES = ['Lumière', 'des Tilleuls', 'Saint-Roch', 'Belle Ourse', 'Garance', 'Roussel', 'du Port', 'Azur', 'Fauve', 'Clément', 'Marceau', 'des Lilas']

/** Everyone else, for the long tail of past conversations. */
const CUSTOMERS: Customer[] = [
  ...Object.values(STORY_CUSTOMERS),
  ...Array.from({ length: 80 }, (): Customer => {
    const plan = pick(['Starter', 'Starter', 'Team', 'Team', 'Business'] as const)
    const seats = plan === 'Starter' ? 1 : plan === 'Team' ? int(2, 9) : int(10, 40)
    return { name: `${pick(TRADES)} ${pick(NAMES)}`, plan, seats }
  }),
]

/* Topics and reasons ----------------------------------------------------- */

const RESOLVED_TOPICS = [
  'How to add a logo to invoices',
  'Change the invoice numbering format',
  'Turn a quote into an invoice',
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

/** Shares of hand-off reasons, from the story. */
const REASON_SHARES: [HandoffReason, number][] = [
  ['refund_over_limit', 0.31],
  ['low_confidence', 0.24],
  ['customer_request', 0.19],
  ['missing_article', 0.16],
  ['invoice_dispute', 0.1],
]

/* Segments --------------------------------------------------------------- */

interface Segment {
  /** Days ago, oldest first: [from, to) */
  from: number
  to: number
  total: number
  resolved: number
  handedOff: number
  /** First reply in seconds: [low range, exact median, high range], 40% / 20% / 40%. */
  reply: [[number, number], number, [number, number]]
  /** Mean customer rating for the segment. */
  rating: number
}

/*
 * Story targets (current period, then the period before):
 *   7 days : 1,012 conv., 73.1% resolved, 19.4% handed, 7 s,  4.5   | before: +4%, 69.9%, 20.5%, 9 s,  4.4
 *   30 days: 4,218 conv., 71.4% resolved, 20.6% handed, 9 s,  4.4   | before: +11%, 65.6%, 22.9%, 13 s, 4.2
 *   90 days: 11,640 conv., 66.9% resolved, 24.8% handed, 12 s, 4.2  | before: +26%, 57.5%, 30.8%, 21 s, 3.9
 * Segment counts below are the differences between those windows.
 */
const SEGMENTS: Segment[] = [
  { from: 179, to: 90, total: 9238, resolved: 5312, handedOff: 2845, reply: [[15, 20], 21, [22, 30]], rating: 3.9 },
  { from: 89, to: 60, total: 3622, resolved: 2282, handedOff: 1148, reply: [[12, 12], 12, [13, 22]], rating: 3.96 },
  { from: 59, to: 30, total: 3800, resolved: 2493, handedOff: 870, reply: [[10, 12], 13, [14, 18]], rating: 4.2 },
  { from: 29, to: 14, total: 2233, resolved: 1592, handedOff: 474, reply: [[6, 8], 9, [10, 13]], rating: 4.38 },
  { from: 13, to: 7, total: 973, resolved: 680, handedOff: 199, reply: [[6, 8], 9, [10, 12]], rating: 4.4 },
  { from: 6, to: 0, total: 1012, resolved: 740, handedOff: 196, reply: [[4, 6], 7, [8, 9]], rating: 4.5 },
]

/** A list of exactly n values whose median is the given value. */
function replies(n: number, [low, median, high]: Segment['reply']) {
  const lows = Math.round(n * 0.4)
  const highs = Math.round(n * 0.4)
  return shuffle([
    ...Array.from({ length: lows }, () => int(low[0], low[1])),
    ...Array.from({ length: n - lows - highs }, () => median),
    ...Array.from({ length: highs }, () => int(high[0], high[1])),
  ])
}

/** n ratings from 1 to 5 averaging `mean`: 4% twos, 10% threes, the rest fours and fives. */
function ratings(n: number, mean: number) {
  const twos = Math.round(n * 0.04)
  const threes = Math.round(n * 0.1)
  const fives = Math.round(n * (mean - 3.82))
  const fours = n - twos - threes - fives
  return shuffle([...Array(twos).fill(2), ...Array(threes).fill(3), ...Array(fours).fill(4), ...Array(fives).fill(5)])
}

function reasons(n: number): HandoffReason[] {
  const list: HandoffReason[] = []
  for (const [reason, share] of REASON_SHARES) list.push(...Array<HandoffReason>(Math.round(n * share)).fill(reason))
  while (list.length < n) list.push('low_confidence')
  return shuffle(list.slice(0, n))
}

/** Spread a segment's conversations over its days: fewer at weekends, a little growth over time. */
function dayStarts(segment: Segment): number[] {
  const days = Array.from({ length: segment.from - segment.to + 1 }, (_, i) => segment.from - i)
  const today = new Date(NOW)
  today.setUTCHours(0, 0, 0, 0)
  const weights = days.map((d, i) => {
    const date = new Date(today.getTime() - d * DAY)
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
    const partial = d === 0 ? (NOW.getTime() - today.getTime()) / DAY : 1
    return (weekend ? 0.5 : 1) * (1 + (0.15 * i) / days.length) * between(0.9, 1.1) * partial
  })
  const sum = weights.reduce((a, b) => a + b, 0)
  const counts = weights.map((w) => Math.floor((w / sum) * segment.total))
  for (let i = 0; counts.reduce((a, b) => a + b, 0) < segment.total; i = (i + 1) % counts.length) {
    if (days[i] !== 0 || i === counts.length - 1) counts[i]++
  }
  return days.flatMap((d, i) => {
    const start = today.getTime() - d * DAY
    const length = d === 0 ? NOW.getTime() - start - 3 * 3600_000 : DAY
    return Array.from({ length: counts[i] }, () => start + rand() * length)
  })
}

function confidenceFor(outcome: Outcome, reason?: HandoffReason) {
  // Above the 60% hand-off threshold when the agent answered alone.
  if (outcome === 'resolved_by_agent') return int(71, 98)
  if (outcome === 'abandoned') return int(40, 90)
  if (reason === 'low_confidence') return int(18, 58)
  if (reason === 'customer_request') return int(60, 95)
  return int(30, 75)
}

let seq = 10000

function generateSegment(segment: Segment): Conversation[] {
  const outcomes = shuffle<Outcome>([
    ...Array<Outcome>(segment.resolved).fill('resolved_by_agent'),
    ...Array<Outcome>(segment.handedOff).fill('handed_off'),
    ...Array<Outcome>(segment.total - segment.resolved - segment.handedOff).fill('abandoned'),
  ])
  const starts = dayStarts(segment).sort((a, b) => a - b)
  const replyTimes = replies(segment.total, segment.reply)
  const handoffReasons = reasons(segment.handedOff)
  const rated = outcomes.map((o) => o !== 'abandoned' && rand() < 0.62)
  const scores = ratings(rated.filter(Boolean).length, segment.rating)

  return outcomes.map((outcome, i) => {
    const reason = outcome === 'handed_off' ? handoffReasons.pop()! : undefined
    const started = new Date(starts[i])
    const conversation: Conversation = {
      id: `C-${seq++}`,
      customer: pick(CUSTOMERS),
      topic: reason ? pick(HANDOFF_TOPICS[reason]) : pick(RESOLVED_TOPICS),
      channel: rand() < 0.75 ? 'chat' : 'email',
      startedAt: started.toISOString(),
      outcome,
      confidence: confidenceFor(outcome, reason),
      firstReplySeconds: replyTimes[i],
    }
    if (rated[i]) conversation.rating = scores.pop()
    if (reason) {
      conversation.handoff = {
        reason,
        at: new Date(started.getTime() + between(1, 4) * 60000).toISOString(),
        status: 'closed',
      }
    }
    return conversation
  })
}

/* The story's own conversations ----------------------------------------- */

const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60000).toISOString()

interface Featured {
  customer: Customer
  topic: string
  reason?: HandoffReason
  confidence: number
  waitingMinutes: number
  status?: 'waiting' | 'in_progress'
}

/** The five customers waiting for a person, oldest first, plus Cabinet Morel. */
const FEATURED: Featured[] = [
  { customer: STORY_CUSTOMERS.ardent, topic: 'Refund of an annual plan after 40 days', reason: 'refund_over_limit', confidence: 41, waitingMinutes: 38 },
  { customer: STORY_CUSTOMERS.kale, topic: 'VAT number rejected on invoice', reason: 'missing_article', confidence: 28, waitingMinutes: 26 },
  { customer: STORY_CUSTOMERS.verdier, topic: 'Duplicate charge in November', reason: 'invoice_dispute', confidence: 63, waitingMinutes: 19 },
  { customer: STORY_CUSTOMERS.nomade, topic: 'Export of all invoices for an audit', reason: 'customer_request', confidence: 88, waitingMinutes: 11 },
  { customer: STORY_CUSTOMERS.ruisseau, topic: 'Payment reminder sent to the wrong contact', reason: 'low_confidence', confidence: 35, waitingMinutes: 4 },
  // Resolved by the agent at 67%: a threshold raised to 70% would hand it over.
  { customer: STORY_CUSTOMERS.morel, topic: 'Change the invoice numbering format', confidence: 67, waitingMinutes: 52 },
]

/**
 * Today's most recent conversations become the story's: same outcome counts,
 * but with the customers, topics and confidence the story names.
 */
function feature(list: Conversation[]) {
  const midnight = new Date(NOW).setUTCHours(0, 0, 0, 0)
  const today = list.filter((c) => Date.parse(c.startedAt) >= midnight)
  const used = new Set<Conversation>()
  for (const f of FEATURED) {
    const outcome: Outcome = f.reason ? 'handed_off' : 'resolved_by_agent'
    const target = today.find((c) => c.outcome === outcome && !used.has(c))
    if (!target) continue
    used.add(target)
    const at = minutesAgo(f.waitingMinutes)
    Object.assign(target, {
      customer: f.customer,
      topic: f.topic,
      confidence: f.confidence,
      startedAt: new Date(Date.parse(at) - 3 * 60000).toISOString(),
    })
    if (f.reason) target.handoff = { reason: f.reason, at, status: f.status ?? 'waiting' }
  }
}

function generate(): Conversation[] {
  const list = SEGMENTS.flatMap(generateSegment)
  feature(list)
  return list.sort((a, b) => a.startedAt.localeCompare(b.startedAt))
}

export const CONVERSATIONS: Conversation[] = generate()
