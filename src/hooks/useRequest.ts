import { useCallback, useEffect, useEffectEvent, useState } from 'react'

export type Load<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T }

type Settled<T> = Exclude<Load<T>, { status: 'loading' }>

/**
 * Runs a request and tracks its state. Each answer is stored with the key of
 * the request it belongs to: until the current request answers, the view is
 * loading, without a separate loading flag.
 */
export function useRequest<T>(key: string, request: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [answer, setAnswer] = useState<{ key: string; result: Settled<T> } | null>(null)
  const fullKey = `${key}|${attempt}`

  const run = useEffectEvent((signal: AbortSignal) => request(signal))

  useEffect(() => {
    const controller = new AbortController()
    run(controller.signal)
      .then((data) => setAnswer({ key: fullKey, result: { status: 'ready', data } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Unknown error.'
        setAnswer({ key: fullKey, result: { status: 'error', message } })
      })
    return () => controller.abort()
  }, [fullKey])

  const load: Load<T> = answer?.key === fullKey ? answer.result : { status: 'loading' }
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { load, retry }
}
