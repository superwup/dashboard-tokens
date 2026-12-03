import { useMemo, useState, type ReactNode } from 'react'
import { ConsoleContext, type Decision } from './console.ts'

/** Decisions and the hand-off threshold live for the visit; nothing is saved. */
export function ConsoleStateProvider({ children }: { children: ReactNode }) {
  const [decisions, setDecisions] = useState<Record<string, Decision>>({})
  const [threshold, setThreshold] = useState(60)
  const value = useMemo(
    () => ({
      decisions,
      decide: (id: string, decision: Decision) => setDecisions((d) => ({ ...d, [id]: decision })),
      threshold,
      setThreshold,
    }),
    [decisions, threshold],
  )
  return <ConsoleContext.Provider value={value}>{children}</ConsoleContext.Provider>
}
