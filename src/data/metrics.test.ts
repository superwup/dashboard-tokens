import { describe, expect, it } from 'vitest'
import { CONVERSATIONS } from './generate.ts'
import { computeOverview, lastDays } from './metrics.ts'

const overview = (days: number) => computeOverview(CONVERSATIONS, lastDays(days), days > 31 ? 'week' : 'day')

describe('overview figures', () => {
  // The figures of the prototype's written story: volume, resolved, handed over, first reply, rating.
  it.each([
    [7, ['1,012', '73.1%', '19.4%', '7 s', '4.5 / 5']],
    [30, ['4,218', '71.4%', '20.6%', '9 s', '4.4 / 5']],
    [90, ['11,640', '66.9%', '24.8%', '12 s', '4.2 / 5']],
  ])('%i days match the story', (days, expected) => {
    expect(overview(days).kpis.map((k) => k.value)).toEqual(expected)
  })

  it.each([7, 30, 90])('the bars of %i days add up to the total', (days) => {
    const { buckets, total } = overview(days)
    expect(buckets.reduce((sum, b) => sum + b.resolved + b.handedOff + b.abandoned, 0)).toBe(total)
  })

  it('an empty workspace gives no conversation and no queue', () => {
    const empty = computeOverview([], lastDays(30), 'day')
    expect([empty.total, empty.queueCount]).toEqual([0, 0])
  })
})
