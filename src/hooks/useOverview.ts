import { useCallback, useEffect, useState } from 'react'
import { fetchOverview, type DemoState } from '../data/api.ts'
import type { Overview } from '../data/metrics.ts'
import type { Period } from '../data/types.ts'

export type Load<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T }

type Settled = Exclude<Load<Overview>, { status: 'loading' }>

export function useOverview(period: Period, demo: DemoState) {
  const [attempt, setAttempt] = useState(0)
  // Each answer is stored with the request it belongs to: until the current
  // request answers, the view is loading, without a separate loading flag.
  const [answer, setAnswer] = useState<{ key: string; result: Settled } | null>(null)
  const key = `${period}|${demo}|${attempt}`

  useEffect(() => {
    const controller = new AbortController()
    fetchOverview(period, demo, controller.signal)
      .then((data) => setAnswer({ key, result: { status: 'ready', data } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Unknown error.'
        setAnswer({ key, result: { status: 'error', message } })
      })
    return () => controller.abort()
  }, [key, period, demo])

  const load: Load<Overview> = answer?.key === key ? answer.result : { status: 'loading' }
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { load, retry }
}
