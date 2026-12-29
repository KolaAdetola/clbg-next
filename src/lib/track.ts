import type { MyApplication } from './applicants'
import type { Kind } from './people'
import type { PublicOpportunity } from './types'
import { picksFor } from './picks'
import { TYPES, isClosed } from './util'

/*
 * What a signed-in student's dashboard shows, worked out from their own records and the public list.
 * No database calls here, so the same rules can be used by any page and tested on their own.
 */
export type TrackLabel = { label: string; tone: '' | 'pill-soon' | 'pill-ok' | 'pill-closed' }
export type Lead = { kind: 'application'; row: MyApplication } | { kind: 'pick'; o: PublicOpportunity }
export type SearchEntry = { id: string; title: string; organiser: string; type: string }

// What a student sees of each stage. Collective Labs' private notes and the assigned exec are never shown.
const STAGE: Record<string, TrackLabel> = {
  New: { label: 'Sent to Collective Labs', tone: 'pill-soon' },
  Helping: { label: 'Collective Labs is helping', tone: 'pill-ok' },
  Submitted: { label: 'Submitted', tone: 'pill-ok' },
  Won: { label: 'Won', tone: 'pill-ok' },
  'Not selected': { label: 'Not selected', tone: 'pill-closed' },
}

/** Where they are with one opportunity. The stage Collective Labs set comes before their own answer. */
export function trackLabel(r: Pick<MyApplication, 'stage' | 'answer'>): TrackLabel {
  if (r.stage) return STAGE[r.stage]
  if (r.answer === 'submitted') return STAGE.Submitted
  return r.answer === 'didnt_apply' ? { label: "Didn't apply", tone: 'pill-closed' } : { label: 'Opened', tone: '' }
}

export const labelsFor = (rows: MyApplication[]): Record<string, TrackLabel> =>
  Object.fromEntries(rows.map((r) => [r.opportunity_id, trackLabel(r)]))

const isOpen = (o: { status: string; deadline: string }) => o.status === 'published' && !isClosed(o)
// Collective Labs has not recorded Submitted, Won or Not selected
const unsettled = (r: MyApplication) => !r.stage || r.stage === 'New' || r.stage === 'Helping'
const ASK_AFTER = 3 * 864e5 // the bell's rule, see syncNotifications

/**
 * Home: the soonest open application they have not finished (or, with none, their next pick), the applications to ask
 * "How did it go?" about, and up to three picks they do not track yet.
 */
export function homeFor(rows: MyApplication[], list: PublicOpportunity[], kind: Kind | null): { lead: Lead | null; questions: MyApplication[]; picks: PublicOpportunity[] } {
  const next = rows
    .filter((r) => isOpen({ status: r.opp_status, deadline: r.deadline }) && unsettled(r) && r.answer !== 'submitted' && r.answer !== 'didnt_apply')
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))[0]
  const questions = rows.filter((r) => r.clicked_at && !r.answer && unsettled(r) && r.opp_status !== 'draft' && Date.now() - +new Date(r.clicked_at) >= ASK_AFTER)
  const tracked = new Set(rows.map((r) => r.opportunity_id))
  const picks = picksFor(list.filter((o) => !tracked.has(String(o.id))), kind, 4)
  if (next) return { lead: { kind: 'application', row: next }, questions, picks: picks.slice(0, 3) }
  return { lead: picks[0] ? { kind: 'pick', o: picks[0] } : null, questions, picks: picks.slice(1) }
}

/** The dashboard's search box: open listings only. */
export const searchEntries = (list: PublicOpportunity[]): SearchEntry[] =>
  list.filter(isOpen).map((o) => ({ id: String(o.id), title: o.title, organiser: o.organiser || '', type: o.type }))

type Param = string | string[] | undefined
const one = (v: Param) => (Array.isArray(v) ? v[0] : v) || ''

/** The search and category in a board address. An unknown category shows everything. */
export function boardFilters(sp: { q?: Param; type?: Param }): { q: string; type: string } {
  const wanted = one(sp.type).trim().toLowerCase()
  return { q: one(sp.q).trim().slice(0, 80), type: TYPES.find((t) => t.toLowerCase() === wanted) || 'All' }
}

/** A student's own Opportunities page, keeping a search or category they arrived with. */
export function boardPath(q: string, type: string): string {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (type && type !== 'All') p.set('type', type)
  return '/account/opportunities' + (p.size ? `?${p}` : '')
}

/** The two views of that page. Anything unexpected in the address shows Browse. */
export const viewOf = (v?: Param): 'browse' | 'mine' => (one(v) === 'mine' ? 'mine' : 'browse')
