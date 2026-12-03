import type { Conversation } from './types.ts'

/** Where a conversation stands, from the supervisor's point of view. */
export type RowStatus = 'decision' | 'with_person' | 'resolved' | 'closed' | 'abandoned'

export function rowStatus(c: Conversation): RowStatus {
  if (c.handoff?.status === 'waiting') return 'decision'
  if (c.handoff?.status === 'with_person') return 'with_person'
  if (c.handoff) return 'closed'
  return c.outcome === 'abandoned' ? 'abandoned' : 'resolved'
}

export const STATUS_LABEL: Record<RowStatus, string> = {
  decision: 'Needs your decision',
  with_person: 'With a person',
  resolved: 'Resolved by agent',
  closed: 'Closed by a person',
  abandoned: 'Abandoned',
}

/**
 * Would this conversation change side if the threshold were `preview`?
 * Only the agent's confidence decided two kinds of conversations: those it
 * answered alone, and those it handed over for low confidence.
 */
export function flipsAt(c: Conversation, applied: number, preview: number): 'to_person' | 'to_agent' | null {
  if (applied === preview) return null
  if (c.outcome === 'resolved_by_agent' && c.confidence < preview && c.confidence >= applied) return 'to_person'
  if (c.handoff?.reason === 'low_confidence' && c.confidence >= preview && c.confidence < applied) return 'to_agent'
  return null
}

const relative = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' })

export function ago(iso: string, now: Date) {
  const minutes = Math.round((now.getTime() - Date.parse(iso)) / 60000)
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 24 * 60) return relative.format(-Math.round(minutes / 60), 'hour')
  return relative.format(-Math.round(minutes / 1440), 'day')
}

/** Times are shown in Paris, where Comptoir's team works. */
export const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
