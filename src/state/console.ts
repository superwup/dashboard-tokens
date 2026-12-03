import { createContext, useContext } from 'react'
import type { AgentPolicy, PolicyChange } from '../data/autonomy.ts'

/** What a person decided on a conversation the agent handed over. */
export type DecisionKind = 'approved' | 'edited' | 'taken_over' | 'sent_back'

export interface Decision {
  kind: DecisionKind
  instruction?: string
}

export const DECISION_LABEL: Record<DecisionKind, string> = {
  approved: 'Approved by you',
  edited: 'Edited by you',
  taken_over: 'Taken over',
  sent_back: 'Back with the agent',
}

export const DECISION_TEXT: Record<DecisionKind, string> = {
  approved: 'Sent the agent’s reply. Logged as approved by you.',
  edited: 'Reply edited and sent by you. Your version is kept for the team to review.',
  taken_over: 'You took over. The agent stays silent in this conversation.',
  sent_back: 'Returned to the agent with your instruction. Its new reply will wait here for you.',
}

export interface ConsoleState {
  decisions: Record<string, Decision>
  decide: (id: string, decision: Decision) => void
  /** Below this confidence, the agent stops and a person decides (the threshold for product questions). */
  threshold: number
  setThreshold: (value: number) => void
  /** What the agent may do on its own; changed only by someone on the team. */
  policy: AgentPolicy
  /** Shown in the menu, such as "v3.2"; each applied change adds 0.1. */
  policyVersion: string
  /** Newest first: your changes in this visit, then earlier ones by the team. */
  changes: PolicyChange[]
  applyPolicy: (next: AgentPolicy, what: string) => void
  undoChange: (index: number) => void
}

export const ConsoleContext = createContext<ConsoleState | null>(null)

export function useConsoleState() {
  const value = useContext(ConsoleContext)
  if (!value) throw new Error('useConsoleState must be used inside ConsoleStateProvider')
  return value
}
