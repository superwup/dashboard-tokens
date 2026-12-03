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

let seq = 27400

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

const minutesAgo = (m: number) => NOW.getTime() - m * 60000
const at = (base: number, plusMinutes: number) => new Date(base + plusMinutes * 60000).toISOString()

interface Featured {
  id: string
  customer: Customer
  topic: string
  confidence: number
  /** Minutes between the last activity and now. */
  minutesAgo: number
  reason?: HandoffReason
  status?: 'waiting' | 'with_person'
  assignee?: string
  why?: string
  draft?: string
  steps: string[]
  /** Who speaks, minutes after the start, and what they say. */
  messages: [from: 'customer' | 'agent' | 'event', minute: number, text: string][]
}

/**
 * The conversations the story names: three wait for a decision, two are with
 * a person, three were resolved by the agent. Cabinet Morel was resolved at
 * 67%: a threshold raised to 70% would send it to a person.
 */
const FEATURED: Featured[] = [
  {
    id: 'C-48213', customer: STORY_CUSTOMERS.ardent, topic: 'Refund of an annual plan after 40 days',
    reason: 'refund_over_limit', status: 'waiting', confidence: 41, minutesAgo: 38,
    why: 'The customer asks for a full refund 40 days into an annual plan. Policy lets the agent refund on its own up to 30 days.',
    draft: 'Hello Camille, I understand the plan no longer fits your team. As you are past the 30-day window, I can offer a prorated refund of 412.50 € for the remaining months, or a switch to the monthly plan with no fee. Which would you prefer?',
    steps: ['Identified the request as a refund on an annual plan', 'Checked the subscription: paid 26 October, 6 seats', 'Read the refund policy: automatic refunds stop at 30 days', 'Calculated a prorated amount and drafted an offer', 'Stopped and handed over: amount above its limit'],
    messages: [
      ['customer', 0, 'Hi, we stopped using Comptoir after the first month. Can we get our annual payment back?'],
      ['agent', 0, 'Thanks Camille. I can see your Team plan started on 26 October. Let me check what is possible for you.'],
      ['event', 1, 'Handed to a person: refund above the agent’s limit, confidence 41%.'],
    ],
  },
  {
    id: 'C-48207', customer: STORY_CUSTOMERS.kale, topic: 'VAT number rejected on invoice',
    reason: 'missing_article', status: 'waiting', confidence: 28, minutesAgo: 26,
    why: 'No article in the knowledge base covers VAT numbers from outside the EU. The agent would be guessing.',
    draft: 'Hello, thanks for flagging this. Our team is checking how to record a Swiss VAT number on your invoices and will come back to you today.',
    steps: ['Found the invoice settings of the account', 'Searched the knowledge base for non-EU VAT numbers: no match', 'Drafted a holding reply instead of an answer', 'Handed over and flagged a missing article'],
    messages: [
      ['customer', 0, 'Your form refuses our VAT number CHE-123.456.789. We are based in Geneva.'],
      ['event', 0, 'Handed to a person: topic missing from the knowledge base, confidence 28%.'],
    ],
  },
  {
    id: 'C-48199', customer: STORY_CUSTOMERS.verdier, topic: 'Duplicate charge in November',
    reason: 'invoice_dispute', status: 'waiting', confidence: 57, minutesAgo: 19,
    why: 'Two payments of 1,180 € appear on 1 November. The agent found one possible duplicate but cannot issue a refund on disputed payments.',
    draft: 'Hello Inès, you are right: we charged your card twice on 1 November. I have asked our billing team to refund the second payment of 1,180 €. You will receive a confirmation by email.',
    steps: ['Listed the November payments: two identical charges', 'Matched them to one invoice only', 'Drafted a refund confirmation', 'Handed over: disputed payments need a person'],
    messages: [
      ['customer', 0, 'We were charged twice this month. Please fix this quickly, our accountant is asking.'],
      ['agent', 0, 'Sorry about this, Inès. I can see two payments on 1 November and I am checking them now.'],
      ['event', 1, 'Handed to a person: invoice dispute, confidence 57%.'],
    ],
  },
  {
    id: 'C-48190', customer: STORY_CUSTOMERS.nomade, topic: 'Export of all invoices for an audit',
    reason: 'customer_request', status: 'with_person', assignee: 'Lucas', confidence: 88, minutesAgo: 11,
    steps: ['Explained how to export invoices as CSV', 'Customer asked to speak to a person', 'Handed over at the customer’s request'],
    messages: [
      ['customer', 0, 'Can I talk to someone? I need to be sure the export is complete for our auditor.'],
      ['event', 0, 'Handed to a person at the customer’s request. Assigned to Lucas.'],
    ],
  },
  {
    id: 'C-48184', customer: STORY_CUSTOMERS.ruisseau, topic: 'Payment reminder sent to the wrong contact',
    reason: 'low_confidence', status: 'with_person', assignee: 'Sarah', confidence: 35, minutesAgo: 4,
    steps: ['Found two contacts on the client record', 'Could not tell which one should get reminders', 'Handed over. Assigned to Sarah'],
    messages: [
      ['customer', 0, 'Your reminder went to our old bookkeeper. Who changed the contact?'],
      ['event', 0, 'Handed to a person: low confidence 35%. Assigned to Sarah.'],
    ],
  },
  {
    id: 'C-48172', customer: STORY_CUSTOMERS.quaiOuest, topic: 'Add a logo to quotes', confidence: 94, minutesAgo: 60,
    steps: ['Matched the question to the article “Brand your documents”', 'Sent the steps', 'Customer confirmed it worked'],
    messages: [
      ['customer', 0, 'How do I put our logo on quotes?'],
      ['agent', 0, 'Go to Settings, then Documents, then Branding, and upload a PNG or SVG. It appears on quotes and invoices.'],
      ['customer', 4, 'Done, thanks!'],
    ],
  },
  {
    id: 'C-48166', customer: STORY_CUSTOMERS.morel, topic: 'Change the invoice numbering', confidence: 67, minutesAgo: 120,
    steps: ['Matched the article “Invoice numbering”', 'Warned that numbering can only change from the next fiscal year', 'Customer closed the conversation'],
    messages: [
      ['customer', 0, 'Can we restart invoice numbers at 1?'],
      ['agent', 0, 'You can set a new sequence starting next fiscal year, to keep your current year compliant. Here is how.'],
    ],
  },
  {
    id: 'C-48161', customer: STORY_CUSTOMERS.halles, topic: 'Connect a second bank account', confidence: 91, minutesAgo: 180,
    steps: ['Matched the article “Bank connections”', 'Sent the steps', 'Customer confirmed'],
    messages: [
      ['customer', 0, 'Can we add a second bank account?'],
      ['agent', 0, 'Yes. Open Banking, then Add an account. Both accounts sync every night.'],
    ],
  },
]

/**
 * Today's conversations become the story's: same outcome counts, so the
 * figures do not move, but with the customers, topics and words the story names.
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
    // Give the story's id to this conversation; whoever had it takes the old one.
    const holder = list.find((c) => c.id === f.id)
    if (holder) holder.id = target.id
    const lastMinute = Math.max(...f.messages.map(([, m]) => m))
    const start = minutesAgo(f.minutesAgo) - lastMinute * 60000
    Object.assign(target, {
      id: f.id,
      customer: f.customer,
      topic: f.topic,
      confidence: f.confidence,
      startedAt: at(start, 0),
      details: {
        why: f.why,
        draft: f.draft,
        steps: f.steps,
        messages: f.messages.map(([from, minute, text]) => ({ from, at: at(start, minute), text })),
      },
    })
    if (f.reason) target.handoff = { reason: f.reason, at: at(start, lastMinute), status: f.status!, assignee: f.assignee }
  }
}

function generate(): Conversation[] {
  const list = SEGMENTS.flatMap(generateSegment)
  feature(list)
  return list.sort((a, b) => a.startedAt.localeCompare(b.startedAt))
}

export const CONVERSATIONS: Conversation[] = generate()
