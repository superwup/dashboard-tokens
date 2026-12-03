import { useMemo, useState, type ReactNode } from 'react'
import { INITIAL_POLICY, PAST_CHANGES, type AgentPolicy, type PolicyChange } from '../data/autonomy.ts'
import { ConsoleContext, type Decision } from './console.ts'

/** Decisions and the agent's policy live for the visit; nothing is saved. */
export function ConsoleStateProvider({ children }: { children: ReactNode }) {
  const [decisions, setDecisions] = useState<Record<string, Decision>>({})
  const [policy, setPolicy] = useState<AgentPolicy>(INITIAL_POLICY)
  const [mine, setMine] = useState<PolicyChange[]>([])

  const value = useMemo(() => {
    const applyPolicy = (next: AgentPolicy, what: string) => {
      setMine((m) => [{ who: 'You', when: 'just now', what, before: policy }, ...m])
      setPolicy(next)
    }
    const threshold = policy.actions.answer.threshold
    return {
      decisions,
      decide: (id: string, decision: Decision) => setDecisions((d) => ({ ...d, [id]: decision })),
      threshold,
      // The threshold set from Conversations is the one for product questions, logged like any other change.
      setThreshold: (next: number) =>
        applyPolicy(
          { ...policy, actions: { ...policy.actions, answer: { ...policy.actions.answer, threshold: next } } },
          `Answer a product question: hand over below ${threshold}% → ${next}%`,
        ),
      policy,
      policyVersion: `v3.${2 + mine.length}`,
      changes: [...mine, ...PAST_CHANGES],
      applyPolicy,
      undoChange: (index: number) => {
        const change = mine[index]
        if (!change?.before) return
        setPolicy(change.before)
        setMine((m) => m.slice(index + 1))
      },
    }
  }, [decisions, policy, mine])

  return <ConsoleContext.Provider value={value}>{children}</ConsoleContext.Provider>
}
