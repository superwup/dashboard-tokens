/**
 * Add-on agents a Comptoir workspace can buy. Each one says what it does on
 * its own and what always waits for a person, before anyone pays for it.
 * Catalogue prices exclude VAT (20%). All names, people and figures are fictional.
 */

/** Below this many reviews, an agent is not ranked by its rating. */
export const MIN_REVIEWS_TO_RATE = 10

export const TRIAL_DAYS = 14
const VAT_RATE = 0.2

export type NeedId = 'paid' | 'books' | 'support'

export const NEEDS: { id: NeedId; title: string; desc: string }[] = [
  { id: 'paid', title: 'Get paid faster', desc: 'Reminders, payment plans, fewer mistakes on invoices.' },
  { id: 'books', title: 'Reduce manual accounting', desc: 'Bank matching, VAT checks and receipts done before you look.' },
  { id: 'support', title: 'Improve customer support', desc: 'Disputes sorted and customers answered in their language.' },
]

/** What a person can do from an agent's card. */
export type AgentAction = 'add' | 'trial' | 'cancel' | 'remind' | 'remove' | 'support' | 'settings'

export type AgentStatus =
  /** Can be added: the trial starts once the agent is ready, not at checkout. */
  | { kind: 'available' }
  /** In trial: it turns paid on its own, with a reminder first; cancelling keeps it active to the end. */
  | { kind: 'trial'; endsOn: string; reminderOn: string; firstCharge: string }
  /** The person who asked cannot buy: someone with billing rights approves this exact offer. */
  | { kind: 'approval'; approver: string; requestedBy: string; validUntil: string }
  /** Activation failed: nothing is billed until the agent works, and it can be removed alone. */
  | { kind: 'failed'; since: string }
  /** Installed and running (free agents have no trial). */
  | { kind: 'installed'; since: string }

export interface MarketAgent {
  id: string
  name: string
  /** Two letters shown in the agent's tile. */
  mono: string
  publisher: string
  category: string
  need: NeedId
  summary: string
  /** Monthly price excluding VAT; null for a free agent. */
  price: number | null
  rating: number
  reviews: number
  /** The one rule a buyer should know first. */
  safeguard: string
  /** Picked by the Comptoir team for invoicing teams. */
  featured?: boolean
  /** What it does without asking anyone. */
  alone: string[]
  /** What it prepares, then leaves to a person. */
  waits: string[]
  status: AgentStatus
}

/** Dates follow the demo's today, 3 December 2026: trials and approvals last 14 days, with a reminder 3 days before a trial ends. */
export const MARKET_AGENTS: MarketAgent[] = [
  {
    id: 'dispute-triage', name: 'Dispute triage', mono: 'DT', publisher: 'Comptoir', category: 'Support', need: 'support',
    summary: 'Spend less time reviewing invoice disputes.', price: 29, rating: 4.6, reviews: 212, featured: true,
    safeguard: 'Every credit note needs a person’s approval',
    alone: ['Reads the dispute and the matching invoice', 'Collects receipts, delivery proof and the customer thread'],
    waits: ['Accepting or contesting a dispute', 'Any credit note or message sent to the bank'],
    status: { kind: 'available' },
  },
  {
    id: 'bank-reconciliation', name: 'Bank reconciliation', mono: 'BR', publisher: 'Ledgerline', category: 'Accounting', need: 'books',
    summary: 'Close the month without matching payments by hand.', price: 19, rating: 4.4, reviews: 58, featured: true,
    safeguard: 'A person confirms every partial payment',
    alone: ['Matches a payment to one invoice when amount and reference agree', 'Flags partial and duplicate payments'],
    waits: ['Splitting one payment across several invoices', 'Writing off a difference, however small'],
    status: { kind: 'trial', endsOn: '14 Dec', reminderOn: '11 Dec', firstCharge: '15 Dec' },
  },
  {
    id: 'overdue-reminders', name: 'Overdue invoice reminders', mono: 'OR', publisher: 'Comptoir', category: 'Billing', need: 'paid',
    summary: 'Polite reminders for late invoices, on your schedule.', price: null, rating: 4.3, reviews: 97,
    safeguard: 'Final notices always wait for a person',
    alone: ['Sends the first and second reminder', 'Stops reminding as soon as the payment arrives'],
    waits: ['A final notice or any mention of penalties', 'Handing a debt to a collection agency'],
    status: { kind: 'available' },
  },
  {
    id: 'payment-plans', name: 'Payment plan proposals', mono: 'PP', publisher: 'Stepwise', category: 'Billing', need: 'paid',
    summary: 'Offer instalment plans to customers who ask for time.', price: 38, rating: 4.1, reviews: 31,
    safeguard: 'A person approves every plan before it is sent',
    alone: ['Drafts a plan from the amount due and the customer’s history', 'Tracks each instalment once a plan is agreed'],
    waits: ['Sending a plan to the customer', 'Waiving interest or fees'],
    status: { kind: 'failed', since: '1 Dec' },
  },
  {
    id: 'duplicate-detection', name: 'Duplicate detection', mono: 'DD', publisher: 'Comptoir', category: 'Billing', need: 'paid',
    summary: 'Catch invoices sent twice before your customer does.', price: null, rating: 4.5, reviews: 8,
    safeguard: 'Never cancels an invoice on its own',
    alone: ['Compares new invoices with the last 90 days', 'Holds a likely duplicate before it is sent'],
    waits: ['Cancelling or crediting an invoice', 'Releasing a held invoice'],
    status: { kind: 'available' },
  },
  {
    id: 'vat-check', name: 'VAT number check', mono: 'VA', publisher: 'Tally Labs', category: 'Accounting', need: 'books',
    summary: 'Stop invoices bouncing on a wrong VAT number.', price: 9, rating: 4.8, reviews: 4,
    safeguard: 'Never changes a VAT rate on its own',
    alone: ['Checks the number and stores the register’s answer', 'Re-checks numbers once a quarter'],
    waits: ['Changing the VAT rate on an invoice', 'Blocking a customer whose number is invalid'],
    status: { kind: 'approval', approver: 'Sarah Collins', requestedBy: 'Tom', validUntil: '16 Dec' },
  },
  {
    id: 'translation', name: 'Translation', mono: 'TR', publisher: 'Comptoir', category: 'Support', need: 'support',
    summary: 'Answer customers in their own language.', price: null, rating: 4.2, reviews: 140,
    safeguard: 'Shows the original next to every translation',
    alone: ['Translates incoming messages and suggested replies', 'Keeps product names and amounts untranslated'],
    waits: ['Sending a translated reply', 'Translating a legal document'],
    status: { kind: 'installed', since: 'Sep 2026' },
  },
  {
    id: 'expense-receipts', name: 'Expense receipts', mono: 'ER', publisher: 'Ledgerline', category: 'Accounting', need: 'books',
    summary: 'Turn photos of receipts into expense lines.', price: 15, rating: 3.9, reviews: 44,
    safeguard: 'A person approves every expense above €100',
    alone: ['Reads amount, date, VAT and supplier from a photo', 'Files the receipt with the matching bank line'],
    waits: ['Approving an expense above €100', 'Reimbursing anyone'],
    status: { kind: 'available' },
  },
]

/** “€29/mo”, or “Free”. Catalogue prices exclude VAT. */
export const priceLabel = (a: MarketAgent) => (a.price === null ? 'Free' : `€${a.price}/mo`)

/** Monthly price including VAT, as charged: “€34.80”. */
export const priceInclVat = (a: MarketAgent) => (a.price === null ? '€0' : `€${(a.price * (1 + VAT_RATE)).toFixed(2)}`)

/** Agents the workspace already has, whatever their state. */
export const isOwned = (a: MarketAgent) => a.status.kind !== 'available'
