import { beforeEach, describe, expect, it } from 'vitest'
import { myApplications } from '@/lib/applicants'
import { publicList } from '@/lib/board'
import { recordClick } from '@/lib/clicks'
import { boardFilters, boardPath, homeFor, labelsFor, searchEntries, trackLabel, viewOf } from '@/lib/track'
import { inDays, makeOpp, makeStudent, q, resetDb } from './support/helpers'

const HOUR = 1 / 24
const row = (id: string, days: number, over = {}): any => ({ opportunity_id: id, title: id, organiser: null, deadline: inDays(days), opp_status: 'published',
  external_url: 'https://forms.gle/x', request_id: null, stage: null, help: [], asked_at: null, clicked_at: inDays(-HOUR), answer: null, ...over })
const opp = (id: string, days: number, over = {}): any => ({ id, title: id, organiser: '', type: 'Grant', audience: 'startup', deadline: inDays(days), status: 'published', ...over })
const leadId = (h: any) => h.lead && (h.lead.kind === 'pick' ? h.lead.o.id : h.lead.row.opportunity_id)

describe('status labels', () => {
  it.each([
    [null, null, 'Opened', ''], [null, 'stuck', 'Opened', ''], [null, 'submitted', 'Submitted', 'pill-ok'], [null, 'didnt_apply', "Didn't apply", 'pill-closed'],
    ['New', null, 'Sent to Collective Labs', 'pill-soon'], ['Helping', 'stuck', 'Collective Labs is helping', 'pill-ok'],
    ['Submitted', 'submitted', 'Submitted', 'pill-ok'], ['Won', 'submitted', 'Won', 'pill-ok'], ['Not selected', 'submitted', 'Not selected', 'pill-closed'],
  ])('stage %j, answer %j reads %s', (stage, answer, label, tone) => expect(trackLabel({ stage, answer } as any)).toEqual({ label, tone }))
  it('are looked up by listing', () =>
    expect(labelsFor([row('a', 1), row('b', 1, { answer: 'submitted' })])).toEqual({ a: { label: 'Opened', tone: '' }, b: { label: 'Submitted', tone: 'pill-ok' } }))
})

describe('the next deadline on Home', () => {
  it('is the soonest open one they have not finished', () => {
    const rows = [row('later', 9), row('soon', 2), row('done', 1, { answer: 'submitted' }), row('skipped', 1, { answer: 'didnt_apply' }), row('won', 1, { stage: 'Won' })]
    expect(leadId(homeFor(rows, [], 'startup'))).toBe('soon')
  })
  it('includes one they are stuck on or only asked for help with', () => {
    expect(leadId(homeFor([row('a', 5), row('stuck', 3, { answer: 'stuck', stage: 'Helping' })], [], null))).toBe('stuck')
    expect(leadId(homeFor([row('asked', 3, { clicked_at: null, stage: 'New' })], [], null))).toBe('asked')
  })
  it.each([['closed', { opp_status: 'closed' }], ['draft', { opp_status: 'draft' }], ['past', { deadline: inDays(-1) }]])('is never a %s listing', (_, over) =>
    expect(homeFor([row('x', 3, over)], [], null).lead).toBeNull())
  it('falls back to their next pick, which is then not repeated below', () => {
    const h = homeFor([], [opp('p1', 1), opp('p2', 2), opp('p3', 3), opp('p4', 4), opp('p5', 5)], 'startup')
    expect([leadId(h), h.picks.map((o) => o.id)]).toEqual(['p1', ['p2', 'p3', 'p4']])
  })
  it('shows at most three picks under an application too', () => {
    const h = homeFor([row('mine', 1)], [1, 2, 3, 4].map((n) => opp('p' + n, n)), 'startup')
    expect([leadId(h), h.picks.map((o) => o.id)]).toEqual(['mine', ['p1', 'p2', 'p3']])
  })
  it('is empty, without failing, for someone who has not said startup or developer', () =>
    expect(homeFor([], [opp('p1', 1)], null)).toEqual({ lead: null, questions: [], picks: [] }))
})

describe('questions and picks on Home', () => {
  const ago = (h: number) => ({ clicked_at: inDays(-h * HOUR) })
  it('asks after three days, also once the listing has closed', () => {
    const rows = [row('early', 5, ago(71)), row('due', 5, ago(73)), row('shut', -1, ago(100))]
    expect(homeFor(rows, [], null).questions.map((r) => r.opportunity_id)).toEqual(['due', 'shut'])
  })
  it('does not ask again once anyone has settled it, or for a draft', () => {
    const rows = [row('a', 5, { ...ago(99), answer: 'stuck' }), row('b', 5, { ...ago(99), stage: 'Won' }), row('c', 5, { ...ago(99), opp_status: 'draft' }), row('d', 5, { clicked_at: null, stage: 'New' })]
    expect(homeFor(rows, [], null).questions).toEqual([])
  })
  it('leaves out picks they already track', () =>
    expect(homeFor([row('p1', 1)], [opp('p1', 1), opp('p2', 2)], 'startup').picks.map((o) => o.id)).toEqual(['p2']))
})

it('search holds open listings only, and never the outside link', () => {
  const found = searchEntries([opp('open', 2, { external_url: 'https://forms.gle/x' }), opp('closed', 2, { status: 'closed' }), opp('past', -1), opp('draft', 2, { status: 'draft' })])
  expect(found).toEqual([{ id: 'open', title: 'open', organiser: '', type: 'Grant' }])
})
it.each([['', 'All', ''], ['ai & data', 'All', '?q=ai+%26+data'], ['', 'Grant', '?type=Grant'], ['x', 'Grant', '?q=x&type=Grant']])('board address for %j, %j', (text, type, want) =>
  expect(boardPath(text, type)).toBe('/account/opportunities' + want))
it.each([
  [{}, '', 'All'], [{ q: ' ai ', type: 'grant' }, 'ai', 'Grant'], [{ q: ['a', 'b'], type: ['Event', 'x'] }, 'a', 'Event'], [{ type: 'nonsense' }, '', 'All'], [{ q: 'x'.repeat(200) }, 'x'.repeat(80), 'All'],
])('reads the search and category from %j', (sp, text, type) => expect(boardFilters(sp as any)).toEqual({ q: text, type }))
it.each([[undefined, 'browse'], ['mine', 'mine'], ['xyz', 'browse'], [['mine', 'x'], 'mine'], [['x', 'mine'], 'browse']])('view %j is %s', (v, want) => expect(viewOf(v as any)).toBe(want))

describe('with real records', () => {
  beforeEach(resetDb)
  it('a listing an exec takes back to draft stops leading Home', async () => {
    const me = await makeStudent({ kind: 'startup' }), o = await makeOpp({ title: 'Mine' })
    await recordClick(me.id, o.id)
    const home = async () => homeFor(await myApplications(me.id), await publicList(), 'startup')
    expect(leadId(await home())).toBe(o.id)
    await q("update opportunities set status = 'draft' where id = $1", [o.id])
    expect(await home()).toEqual({ lead: null, questions: [], picks: [] })
  })
})
