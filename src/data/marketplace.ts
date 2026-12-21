/**
 * Add-on agents a Comptoir workspace can buy. Each one says what it does on
 * its own and what always waits for a person, before anyone pays for it.
 * Prices include VAT. All names, people and figures are fictional.
 */

/** Below this many reviews, an agent is not ranked by its rating (decision OD-06). */
export const MIN_REVIEWS_TO_RATE = 10

export const TRIAL_DAYS = 14

export type AgentStatus =
  /** Can be added: the trial starts once the agent is ready, not at checkout (OD-07). */
  | { kind: 'available' }
  /** In trial: it turns paid on its own, with a reminder first (OD-03). Cancelling keeps it active to the end of the trial (OD-04). */
  | { kind: 'trial'; endsOn: string; reminderOn: string; firstCharge: string }
  /** The person who asked cannot buy: someone with billing rights approves this exact offer (OD-05). */
  | { kind: 'approval'; approver: string; requestedBy: string; validUntil: string }
  /** Activation failed: nothing is billed until the agent works (OD-08), and it can be removed alone (OD-11). */
  | { kind: 'failed'; since: string }

export interface MarketAgent {
  id: string
  name: string
  summary: string
  /** Monthly price, VAT included. */
  price: string
  rating: number
  reviews: number
  /** What it does without asking anyone. */
  alone: string[]
  /** What it prepares, then leaves to a person. */
  waits: string[]
  status: AgentStatus
}

export const MARKET_AGENTS: MarketAgent[] = [
  {
    id: 'dispute-triage',
    name: 'Dispute triage',
    summary: 'Sorts payment disputes and gathers the evidence your team needs to answer them.',
    price: '€34.80',
    rating: 4.6,
    reviews: 38,
    alone: ['Reads the dispute and the matching invoice', 'Collects receipts, delivery proof and the customer thread'],
    waits: ['Accepting or contesting a dispute', 'Any message sent to the bank'],
    status: { kind: 'available' },
  },
  {
    id: 'bank-reconciliation',
    name: 'Bank reconciliation',
    summary: 'Matches bank lines with invoices every morning and flags the ones it cannot match.',
    price: '€22.80',
    rating: 4.4,
    reviews: 21,
    alone: ['Matches a payment to one invoice when amount and reference agree', 'Flags partial and duplicate payments'],
    waits: ['Splitting one payment across several invoices', 'Writing off a difference, however small'],
    status: { kind: 'trial', endsOn: '31 Dec', reminderOn: '29 Dec', firstCharge: '1 Jan 2027' },
  },
  {
    id: 'vat-check',
    name: 'VAT number check',
    summary: 'Checks a customer’s VAT number against the EU register before the first invoice goes out.',
    price: '€10.80',
    rating: 4.8,
    reviews: 4,
    alone: ['Checks the number and stores the register’s answer', 'Re-checks numbers once a quarter'],
    waits: ['Changing the VAT rate on an invoice', 'Blocking a customer whose number is invalid'],
    status: { kind: 'approval', approver: 'Sarah Collins', requestedBy: 'Tom', validUntil: '4 Jan' },
  },
  {
    id: 'dunning',
    name: 'Payment reminders',
    summary: 'Sends polite reminders for late invoices, on the schedule and in the tone you choose.',
    price: '€16.80',
    rating: 4.2,
    reviews: 57,
    alone: ['Sends the first and second reminder', 'Stops reminding as soon as the payment arrives'],
    waits: ['A final notice or any mention of penalties', 'Handing a debt to a collection agency'],
    status: { kind: 'failed', since: '18 Dec' },
  },
]
