import { describe, expect, it } from 'vitest'
import { ACTIONS, INITIAL_POLICY, volumeOf, waitedForPerson } from './autonomy.ts'
import { CONVERSATIONS } from './generate.ts'
import { flipsAt } from './status.ts'

describe('autonomy by action', () => {
  it.each(ACTIONS)('$name starts at or below its cap', (action) => {
    expect(INITIAL_POLICY.actions[action.id].level).toBeLessThanOrEqual(action.cap)
  })

  it.each(ACTIONS)('$name: every case waits for a person when approval is required', (action) => {
    const setting = { ...INITIAL_POLICY.actions[action.id], level: 2 as const }
    expect(waitedForPerson(action, setting, INITIAL_POLICY.refundLimits)).toBe(volumeOf(action))
  })

  it.each(ACTIONS.filter((a) => a.usesThreshold))('$name: a higher threshold never sends fewer cases to a person', (action) => {
    const waits = [40, 50, 60, 70, 80, 90].map((threshold) =>
      waitedForPerson(action, { level: 3, threshold }, INITIAL_POLICY.refundLimits),
    )
    expect(waits).toEqual([...waits].sort((a, b) => a - b))
  })
})

describe('threshold preview', () => {
  it('changes nothing at the applied threshold', () => {
    expect(CONVERSATIONS.some((c) => flipsAt(c, 60, 60))).toBe(false)
  })

  it('only sends conversations to a person when raised, and to the agent when lowered', () => {
    const sides = (preview: number) => new Set(CONVERSATIONS.map((c) => flipsAt(c, 60, preview)).filter(Boolean))
    expect([...sides(70)]).toEqual(['to_person'])
    expect([...sides(50)]).toEqual(['to_agent'])
  })
})
