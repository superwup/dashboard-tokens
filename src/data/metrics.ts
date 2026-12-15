import { NOW } from './generate.ts'
import type { Conversation, HandoffReason } from './types.ts'

export const DAY = 86_400_000

/** Midnight (UTC) of the demo's today, 3 December 2026. */
export const TODAY = new Date(NOW).setUTCHours(0, 0, 0, 0)
/** The first day the console keeps detailed data for: 90 days, from 5 September. */
export const FIRST_DAY = TODAY - 89 * DAY

/** A range of whole days, both ends included, as UTC midnights. */
export interface DayRange {
  from: number
  to: number
}

export type Granularity = 'day' | 'week'

export const rangeDays = (r: DayRange) => Math.round((r.to - r.from) / DAY) + 1

/** The last n calendar days, today included. */
export const lastDays = (n: number): DayRange => ({ from: TODAY - (n - 1) * DAY, to: TODAY })

/** Daily bars up to a month, weekly beyond; ranges under two weeks are always daily. */
export const defaultGranularity = (r: DayRange): Granularity => (rangeDays(r) > 31 ? 'week' : 'day')
export const canShowWeeks = (r: DayRange) => rangeDays(r) >= 14

export interface Kpi {
  id: 'volume' | 'resolved' | 'handed' | 'firstReply' | 'rating'
  label: string
  value: string
  delta: string
  /** Whether the change is good news, bad news or neither. */
  trend: 'good' | 'bad' | 'neutral'
}

export interface ChartBucket {
  /** Short label for the axis, such as "4 Nov". */
  label: string
  /** The full span, such as "4–10 Nov", for tooltips. */
  span: string
  resolved: number
  handedOff: number
  abandoned: number
}

export interface ReasonShare {
  reason: HandoffReason
  share: number
}

export interface Overview {
  total: number
  kpis: Kpi[]
  buckets: ChartBucket[]
  reasons: ReasonShare[]
  queue: Conversation[]
  queueCount: number
}

const median = (values: number[]) => {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function summarize(list: Conversation[]) {
  const total = list.length
  const resolved = list.filter((c) => c.outcome === 'resolved_by_agent').length
  const handed = list.filter((c) => c.outcome === 'handed_off').length
  const ratings = list.flatMap((c) => (c.rating ? [c.rating] : []))
  return {
    total,
    resolvedRate: total ? resolved / total : 0,
    handedRate: total ? handed / total : 0,
    firstReply: median(list.map((c) => c.firstReplySeconds)),
    rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
  }
}

const pct = (n: number) => `${(n * 100).toFixed(1)}%`
const signed = (n: number, digits = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toFixed(digits)}`
const trend = (change: number, higherIsBetter: boolean): Kpi['trend'] =>
  Math.abs(change) < 1e-9 ? 'neutral' : change > 0 === higherIsBetter ? 'good' : 'bad'

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export const formatDay = (t: number) => dayFormat.format(new Date(t))

/** "4–10 Nov", or "28 Nov – 4 Dec" across two months. */
export function formatSpan(from: number, to: number) {
  if (from === to) return formatDay(from)
  const a = new Date(from)
  const b = new Date(to)
  return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${formatDay(to)}` : `${formatDay(from)} – ${formatDay(to)}`
}

function buckets(list: Conversation[], range: DayRange, granularity: Granularity): ChartBucket[] {
  // Weeks are counted back from the last day, so the latest bar is always a full week.
  const spans: [number, number][] = []
  if (granularity === 'week') {
    for (let end = range.to; end >= range.from; end -= 7 * DAY) spans.unshift([Math.max(range.from, end - 6 * DAY), end])
  } else {
    for (let t = range.from; t <= range.to; t += DAY) spans.push([t, t])
  }
  const result: ChartBucket[] = spans.map(([a, b]) => ({ label: formatDay(a), span: formatSpan(a, b), resolved: 0, handedOff: 0, abandoned: 0 }))
  for (const c of list) {
    const t = Date.parse(c.startedAt)
    const index = spans.findIndex(([, b]) => t < b + DAY)
    const bucket = result[index]
    if (!bucket) continue
    if (c.outcome === 'resolved_by_agent') bucket.resolved++
    else if (c.outcome === 'handed_off') bucket.handedOff++
    else bucket.abandoned++
  }
  return result
}

export function computeOverview(all: Conversation[], range: DayRange, granularity: Granularity): Overview {
  // Compared with the period of the same length just before.
  const days = rangeDays(range)
  const start = range.from
  const end = range.to + DAY - 1
  const prevStart = start - days * DAY
  const inRange = (c: Conversation, a: number, b: number) => {
    const t = Date.parse(c.startedAt)
    return t >= a && t < b
  }
  const current = all.filter((c) => inRange(c, start, end + 1))
  const previous = all.filter((c) => inRange(c, prevStart, start))
  const now = summarize(current)
  const before = summarize(previous)

  const volumeChange = before.total ? (now.total - before.total) / before.total : 0
  const kpis: Kpi[] = [
    { id: 'volume', label: 'Conversations', value: now.total.toLocaleString('en-GB'), delta: `${signed(volumeChange * 100, 0)}%`, trend: 'neutral' },
    { id: 'resolved', label: 'Resolved by the agent', value: pct(now.resolvedRate), delta: `${signed((now.resolvedRate - before.resolvedRate) * 100)} pts`, trend: trend(now.resolvedRate - before.resolvedRate, true) },
    { id: 'handed', label: 'Handed to a human', value: pct(now.handedRate), delta: `${signed((now.handedRate - before.handedRate) * 100)} pts`, trend: trend(now.handedRate - before.handedRate, false) },
    { id: 'firstReply', label: 'Median first reply', value: `${Math.round(now.firstReply)} s`, delta: `${signed(now.firstReply - before.firstReply, 0)} s`, trend: trend(now.firstReply - before.firstReply, false) },
    { id: 'rating', label: 'Customer rating', value: `${now.rating.toFixed(1)} / 5`, delta: signed(now.rating - before.rating), trend: trend(now.rating - before.rating, true) },
  ]

  const handed = current.filter((c) => c.handoff)
  const counts = new Map<HandoffReason, number>()
  for (const c of handed) counts.set(c.handoff!.reason, (counts.get(c.handoff!.reason) ?? 0) + 1)
  const reasons = [...counts]
    .map(([reason, n]) => ({ reason, share: n / handed.length }))
    .sort((a, b) => b.share - a.share)

  // Everyone a person still owes an answer: a decision to take, or a reply in progress.
  const waiting = all
    .filter((c) => c.handoff && c.handoff.status !== 'closed')
    .sort((a, b) => a.handoff!.at.localeCompare(b.handoff!.at))

  return {
    total: now.total,
    kpis,
    buckets: buckets(current, range, granularity),
    reasons,
    queue: waiting.slice(0, 5),
    queueCount: waiting.length,
  }
}
