import { CONVERSATIONS, NOW } from './generate.ts'

/**
 * What the agent may do on its own, action by action. Each action has a
 * level of autonomy and a highest level allowed (the cap), which drops
 * when the action cannot be undone or when the customer pays for a mistake.
 */

export type Level = 0 | 1 | 2 | 3 | 4

export const LEVELS: { short: string; name: string; does: string; guarantee: string }[] = [
  { short: 'Answer', name: 'Answer only', does: 'Explains and answers. Touches nothing.', guarantee: 'the sources behind each answer.' },
  { short: 'Draft', name: 'Draft for review', does: 'Prepares the action but never runs it.', guarantee: 'the full draft before anything happens.' },
  { short: 'Approve', name: 'Act after approval', does: 'Runs the action after an explicit yes from your team.', guarantee: 'a confirmation that matches the risk.' },
  { short: 'Report', name: 'Act, then report', does: 'Runs the action, then tells your team.', guarantee: 'a readable log and an undo for 24 hours.' },
  { short: 'Alone', name: 'Act alone within limits', does: 'Runs the action alone, inside limits you set.', guarantee: 'visible limits, an alert when it steps out, and an instant stop.' },
]

export type ActionId = 'answer' | 'lookup' | 'billing' | 'refundIn' | 'refundOut' | 'plan' | 'invoice' | 'close'

export interface AgentAction {
  id: ActionId
  name: string
  desc: string
  /** Who pays if the agent gets it wrong. */
  bears: string
  undo: string
  cap: Level
  capWhy: string
  /** Whether a confidence threshold applies (actions that change nothing have none). */
  usesThreshold: boolean
  /** How many times the agent met this action in the last 30 days. */
  volume: number
  unit: string
  /** Only refunds within limits have days and amount limits. */
  limits?: boolean
}

export const ACTIONS: AgentAction[] = [
  { id: 'answer', name: 'Answer a product question', desc: 'How-to questions, using the knowledge base', bears: 'Comptoir', undo: 'Yes, a reply can be corrected', cap: 4, capWhy: 'Nothing changes in the customer’s account.', usesThreshold: true, volume: 0, unit: 'conversations' },
  { id: 'lookup', name: 'Look up the customer’s account', desc: 'Plan, invoices, payments. Read only', bears: 'Comptoir', undo: 'Nothing to undo', cap: 4, capWhy: 'Reading changes nothing.', usesThreshold: false, volume: 3020, unit: 'look-ups' },
  { id: 'billing', name: 'Reply about an invoice or a payment', desc: 'Explains amounts, dates, VAT', bears: 'The customer', undo: 'Partly, a wrong answer may be acted on', cap: 3, capWhy: 'The customer may act on a wrong figure before anyone sees it.', usesThreshold: true, volume: 860, unit: 'replies' },
  { id: 'refundIn', name: 'Refund within limits', desc: 'Recent payments, small amounts', bears: 'Comptoir', undo: 'No, the money has left', cap: 4, capWhy: 'Allowed only inside the limits below; the cost stays with Comptoir.', usesThreshold: true, volume: 212, unit: 'refund requests', limits: true },
  { id: 'refundOut', name: 'Refund outside limits', desc: 'Older payments or larger amounts', bears: 'Comptoir and the customer', undo: 'No, the money has left', cap: 1, capWhy: 'Money leaves the account and cannot come back.', usesThreshold: false, volume: 64, unit: 'refund requests' },
  { id: 'plan', name: 'Change a subscription', desc: 'Upgrade, downgrade, switch to monthly', bears: 'The customer', undo: 'Yes, the plan can be switched back', cap: 3, capWhy: 'The customer is billed differently from the next invoice.', usesThreshold: true, volume: 148, unit: 'plan changes' },
  { id: 'invoice', name: 'Correct an invoice or a contact', desc: 'Legal details, reminder recipient', bears: 'The customer', undo: 'Only with a credit note', cap: 1, capWhy: 'A sent invoice is a legal document; fixing it needs a credit note.', usesThreshold: false, volume: 97, unit: 'corrections' },
  { id: 'close', name: 'Close a conversation', desc: 'When the customer confirms it is solved', bears: 'The customer', undo: 'Yes, it can be reopened', cap: 4, capWhy: 'A closed conversation can be reopened at any time.', usesThreshold: true, volume: 3410, unit: 'conversations' },
]

export interface ActionSetting {
  level: Level
  /** Hand over below this confidence (percent). */
  threshold: number
}

export type Tone = 'formal' | 'neutral' | 'warm'

export interface AgentPolicy {
  actions: Record<ActionId, ActionSetting>
  refundLimits: { days: number; amount: number }
  identity: { name: string; tone: Tone }
}

export const INITIAL_POLICY: AgentPolicy = {
  actions: {
    answer: { level: 4, threshold: 60 },
    lookup: { level: 4, threshold: 0 },
    billing: { level: 3, threshold: 70 },
    refundIn: { level: 4, threshold: 75 },
    refundOut: { level: 1, threshold: 0 },
    plan: { level: 2, threshold: 70 },
    invoice: { level: 1, threshold: 0 },
    close: { level: 3, threshold: 60 },
  },
  refundLimits: { days: 30, amount: 250 },
  identity: { name: 'Comptoir Assistant', tone: 'neutral' },
}

export interface PolicyChange {
  who: string
  when: string
  what: string
  /** The policy before this change; only your own changes can be undone. */
  before?: AgentPolicy
}

export const PAST_CHANGES: PolicyChange[] = [
  { who: 'Inès R.', when: '2 Dec', what: 'Close a conversation: Act alone within limits → Act, then report' },
  { who: 'Lucas M.', when: '28 Nov', what: 'Refund within limits: up to 500 € → up to 250 €' },
]

export const TONE_PREVIEW: Record<Tone, string> = {
  formal: 'Good afternoon Ms Ardent. Your Team plan began on 26 October. I am reviewing what can be done regarding your refund request.',
  neutral: 'Hello Camille. Your Team plan started on 26 October. I’m checking what is possible for your refund.',
  warm: 'Hi Camille, thanks for reaching out! I can see your Team plan started on 26 October. Let me see what I can do about that refund.',
}

// The last 30 calendar days, as on the Conversations screen.
const since = new Date(NOW).setUTCHours(0, 0, 0, 0) - 29 * 86_400_000
const RECENT = CONVERSATIONS.filter((c) => Date.parse(c.startedAt) >= since)

/** Product questions: the same count as the Conversations screen (conversations below the threshold that reached a person). */
function belowThreshold(threshold: number) {
  return RECENT.filter((c) => c.confidence < threshold && (c.outcome === 'resolved_by_agent' || c.handoff?.reason === 'low_confidence')).length
}

/** A rough model for the other actions: the lower the confidence bar, the fewer hand-overs. */
const lowShare = (threshold: number) => Math.min(0.9, Math.max(0.03, (threshold - 30) / 110))

/** How many of last month's cases would have waited for a person under this setting. */
export function waitedForPerson(action: AgentAction, setting: ActionSetting, limits: AgentPolicy['refundLimits']): number {
  if (setting.level <= 2) return action.id === 'answer' ? RECENT.length : action.volume
  if (action.id === 'answer') return belowThreshold(setting.threshold)
  let share = action.usesThreshold ? lowShare(setting.threshold) : 0
  if (action.limits) {
    share += limits.days < 30 ? 0.18 : limits.days > 30 ? -0.08 : 0
    share += limits.amount < 250 ? 0.15 : limits.amount > 250 ? -0.06 : 0
    share = Math.min(0.95, Math.max(0, share))
  }
  return Math.round(action.volume * share)
}

export function volumeOf(action: AgentAction) {
  return action.id === 'answer' ? RECENT.length : action.volume
}
