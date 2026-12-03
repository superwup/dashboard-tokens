import { CONVERSATIONS } from './generate.ts'
import { computeOverview, type Overview } from './metrics.ts'
import type { Period } from './types.ts'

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

export async function fetchOverview(period: Period, demo: DemoState, signal?: AbortSignal): Promise<Overview> {
  if (demo === 'loading') {
    await new Promise<never>((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)))
  }
  await wait(450 + Math.random() * 350, signal)
  if (demo === 'error') throw new ApiError('The analytics service did not answer in time.')
  return computeOverview(demo === 'empty' ? [] : CONVERSATIONS, period)
}
