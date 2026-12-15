import { CONVERSATIONS, NOW } from './generate.ts'
import { computeOverview, type DayRange, type Granularity, type Overview } from './metrics.ts'
import type { Conversation } from './types.ts'

/**
 * A fake API. It answers after a realistic delay, and the demo switch can
 * force the states a real service produces: slow, empty, or failing.
 */
export type DemoState = 'live' | 'loading' | 'empty' | 'error'

export class ApiError extends Error {}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })

export async function fetchOverview(range: DayRange, granularity: Granularity, demo: DemoState, signal?: AbortSignal): Promise<Overview> {
  if (demo === 'loading') {
    await new Promise<never>((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)))
  }
  await wait(450 + Math.random() * 350, signal)
  if (demo === 'error') throw new ApiError('The analytics service did not answer in time.')
  return computeOverview(demo === 'empty' ? [] : CONVERSATIONS, range, granularity)
}

export async function fetchConversations(demo: DemoState, signal?: AbortSignal): Promise<Conversation[]> {
  if (demo === 'loading') {
    await new Promise<never>((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)))
  }
  await wait(450 + Math.random() * 350, signal)
  if (demo === 'error') throw new ApiError('The conversation service did not answer in time.')
  if (demo === 'empty') return []
  // Same window as the overview's 30 days: today and the 29 calendar days before.
  const since = new Date(NOW).setUTCHours(0, 0, 0, 0) - 29 * 86_400_000
  return CONVERSATIONS.filter((c) => Date.parse(c.startedAt) >= since)
}

/** A request that only says whether a screen's data arrived: for screens whose data is fixed in this prototype. */
export async function fetchScreen<T>(data: T, empty: T, demo: DemoState, service: string, signal?: AbortSignal): Promise<T> {
  if (demo === 'loading') {
    await new Promise<never>((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)))
  }
  await wait(300 + Math.random() * 300, signal)
  if (demo === 'error') throw new ApiError(`The ${service} did not answer in time.`)
  return demo === 'empty' ? empty : data
}
