export type Outcome = 'resolved_by_agent' | 'handed_off' | 'abandoned'

export type HandoffReason =
  | 'refund_over_limit'
  | 'low_confidence'
  | 'customer_request'
  | 'missing_article'
  | 'invoice_dispute'

/** waiting: a person must decide; with_person: someone is on it; closed: done. */
export type HandoffStatus = 'waiting' | 'with_person' | 'closed'

export interface Customer {
  name: string
  plan: 'Starter' | 'Team' | 'Business'
  seats: number
}

export interface Handoff {
  reason: HandoffReason
  /** When the agent handed the conversation over. */
  at: string
  status: HandoffStatus
  assignee?: string
}

export interface Message {
  from: 'customer' | 'agent' | 'event'
  at: string
  text: string
}

/** What the detail panel tells: why the agent stopped, what it did, the exchange. */
export interface Details {
  why?: string
  /** The reply the agent wrote but did not send. */
  draft?: string
  steps: string[]
  messages: Message[]
}

export interface Conversation {
  id: string
  customer: Customer
  topic: string
  channel: 'chat' | 'email'
  startedAt: string
  outcome: Outcome
  /** How sure the agent was of its last answer, 0 to 100. */
  confidence: number
  firstReplySeconds: number
  /** Customer rating from 1 to 5, when the customer left one. */
  rating?: number
  handoff?: Handoff
  /** Written out for the story's conversations; generated for the others. */
  details?: Details
}

export type Period = '7d' | '30d' | '90d'

export const PERIOD_DAYS: Record<Period, number> = { '7d': 7, '30d': 30, '90d': 90 }

export const HANDOFF_REASON_LABEL: Record<HandoffReason, string> = {
  refund_over_limit: 'Refund above the policy limit',
  low_confidence: 'Low confidence in the answer',
  customer_request: 'Customer asked for a person',
  missing_article: 'Topic missing from the knowledge base',
  invoice_dispute: 'Invoice dispute',
}

export const HANDOFF_REASON_SHORT: Record<HandoffReason, string> = {
  refund_over_limit: 'Refund above limit',
  low_confidence: 'Low confidence',
  customer_request: 'Asked for a person',
  missing_article: 'Missing article',
  invoice_dispute: 'Invoice dispute',
}
