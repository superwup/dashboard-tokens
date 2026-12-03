import type { Conversation, Details, Message } from './types.ts'
import { HANDOFF_REASON_LABEL } from './types.ts'

/**
 * The story's conversations carry their own details. For the thousands of
 * others, the panel gets a short, plausible account built from their data.
 */
export function detailsFor(c: Conversation): Details {
  if (c.details) return c.details
  const start = Date.parse(c.startedAt)
  const at = (minutes: number) => new Date(start + minutes * 60000).toISOString()
  const messages: Message[] = [{ from: 'customer', at: at(0), text: `${c.topic}?`.replace(/\?\?$/, '?') }]

  if (c.outcome === 'resolved_by_agent') {
    messages.push({ from: 'agent', at: at(0), text: 'Here are the steps, from the matching help article. Tell me if anything is unclear.' })
    if (c.rating) messages.push({ from: 'event', at: at(5), text: `Customer rated the answer ${c.rating} out of 5.` })
    return {
      steps: ['Matched the question to a help article', 'Answered with the steps from the article', 'Conversation closed without a hand-off'],
      messages,
    }
  }

  if (c.outcome === 'abandoned') {
    messages.push({ from: 'agent', at: at(0), text: 'Thanks for your message. Could you tell me which invoice this is about?' })
    messages.push({ from: 'event', at: at(30), text: 'No reply from the customer for 30 minutes. Conversation closed.' })
    return { steps: ['Asked the customer for the missing detail', 'No answer: closed after 30 minutes'], messages }
  }

  const reason = c.handoff!.reason
  messages.push({ from: 'event', at: c.handoff!.at, text: `Handed to a person: ${HANDOFF_REASON_LABEL[reason].toLowerCase()}, confidence ${c.confidence}%.` })
  if (c.handoff!.status === 'closed') messages.push({ from: 'event', at: at(40), text: 'Answered and closed by the support team.' })
  return {
    steps: ['Read the account and the request', `Stopped: ${HANDOFF_REASON_LABEL[reason].toLowerCase()}`, 'Handed over to the support team'],
    messages,
  }
}
