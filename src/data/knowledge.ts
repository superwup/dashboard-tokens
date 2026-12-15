/**
 * The knowledge base as the agent sees it over the last 30 days: published
 * articles, drafts it cannot read yet, and topics it searched for in vain.
 * Fictional figures, fixed so the story reads the same on every visit.
 */

export type ArticleStatus = 'published' | 'draft' | 'missing'

export interface Article {
  id: string
  title: string
  status: ArticleStatus
  /** Conversations that used it, or searches that found nothing when missing. */
  uses: number
  /** Of those, how many ended with a person. */
  handedOver: number
  summary: string
  latest: string
  /** A conversation to open from the detail panel. */
  conversationId?: string
  /** Position on the map, in a 760 × 420 frame. */
  x: number
  y: number
  /** Which side of the dot the label sits on; by default left on the right half. */
  labelSide?: 'left' | 'right'
}

export const ARTICLES: Article[] = [
  { id: 'refunds', title: 'Refunds and proration', status: 'published', uses: 92, handedOver: 18, summary: 'Refund rules for monthly and annual plans, prorated amounts.', latest: 'Ember Bakery, annual plan refund after 40 days', conversationId: 'C-48213', x: 120, y: 90 },
  { id: 'plans', title: 'Plans and billing cycles', status: 'published', uses: 140, handedOver: 9, summary: 'Changing plan, billing dates, trial end.', latest: 'Sapwood Design, switching to annual billing', x: 300, y: 60 },
  { id: 'credit', title: 'Credit notes', status: 'draft', uses: 21, handedOver: 7, summary: 'Draft by Sarah Collins, not yet visible to the agent.', latest: 'Verdant Living, credit note for a duplicate invoice', conversationId: 'C-48199', x: 80, y: 250 },
  { id: 'invoices', title: 'Creating and sending invoices', status: 'published', uses: 210, handedOver: 12, summary: 'Invoice fields, sending by email, PDF layout.', latest: 'West Quay Brewing, adding a logo to quotes', conversationId: 'C-48172', x: 330, y: 200, labelSide: 'left' },
  { id: 'numbering', title: 'Invoice numbering', status: 'published', uses: 48, handedOver: 11, summary: 'Sequential numbering rules and prefixes.', latest: 'Morel & Partners, prefix for a second activity', conversationId: 'C-48166', x: 330, y: 365 },
  { id: 'vateu', title: 'VAT in the EU', status: 'published', uses: 66, handedOver: 10, summary: 'Intra-EU VAT, reverse charge, VAT number checks.', latest: 'Fernhill Studio, reverse charge for a Belgian client', x: 560, y: 300 },
  { id: 'bank', title: 'Bank connections', status: 'published', uses: 75, handedOver: 14, summary: 'Connecting a bank, sync delays, reconnecting.', latest: 'Market Hall Books, connecting a second bank account', conversationId: 'C-48161', x: 640, y: 60 },
  { id: 'reminders', title: 'Payment reminders', status: 'published', uses: 58, handedOver: 6, summary: 'Reminder schedule and templates.', latest: 'Sapwood Design, changing reminder wording', x: 520, y: 140 },
  { id: 'exports', title: 'Exports for accountants', status: 'published', uses: 39, handedOver: 3, summary: 'CSV and FEC exports, period selection.', latest: 'Nomad Workshop, export of all invoices for an audit', conversationId: 'C-48190', x: 700, y: 210 },
  { id: 'vatout', title: 'VAT numbers from outside the EU', status: 'missing', uses: 9, handedOver: 9, summary: 'Searched 9 times. No article found, every conversation went to a person.', latest: 'Fernhill Studio, Swiss VAT number rejected on invoice', conversationId: 'C-48207', x: 690, y: 400 },
  { id: 'renumber', title: 'Restarting numbering mid-year', status: 'missing', uses: 5, handedOver: 5, summary: 'Searched 5 times. No article found, every conversation went to a person.', latest: 'Morel & Partners, numbering for the new fiscal year', x: 70, y: 320 },
  { id: 'recipient', title: 'Choosing who receives reminders', status: 'missing', uses: 4, handedOver: 4, summary: 'Searched 4 times. No article found, every conversation went to a person.', latest: 'Brookside Farm, reminder sent to a former bookkeeper', conversationId: 'C-48184', x: 400, y: 40 },
]

/** Pairs of articles used in the same conversation. */
export const ARTICLE_LINKS: [string, string][] = [
  ['refunds', 'plans'], ['refunds', 'credit'], ['plans', 'invoices'], ['credit', 'invoices'], ['invoices', 'numbering'], ['invoices', 'vateu'],
  ['vateu', 'vatout'], ['numbering', 'renumber'], ['reminders', 'recipient'], ['bank', 'exports'], ['invoices', 'exports'], ['reminders', 'invoices'],
  ['vateu', 'exports'], ['plans', 'reminders'], ['refunds', 'invoices'], ['plans', 'recipient'],
]

/** People who can be asked to write a missing article. The agent never writes one. */
export const WRITERS = [
  { name: 'Sarah Collins', role: 'billing' },
  { name: 'Daniel Price', role: 'support lead' },
  { name: 'Rachel Hughes', role: 'accounting expert' },
]

/** A published article is "hot" when one use in five or more ends with a person. */
export const isHot = (a: Article) => a.status !== 'missing' && a.handedOver / a.uses >= 0.2

export function neighbours(id: string) {
  return ARTICLE_LINKS.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a))
}
