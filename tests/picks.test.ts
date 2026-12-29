import { beforeEach, describe, expect, it } from 'vitest'
import { importAction, saveOpportunityAction } from '@/app/actions'
import { parseAudience } from '@/lib/people'
import { picksFor } from '@/lib/picks'
import { markdownToOpportunities, parseCSV, rowsToOpportunities } from '@/lib/util'
import { inDays, makeAdmin, makeOpp, q, resetDb, signInAs } from './support/helpers'

beforeEach(resetDb)
const o = (id: string, audience: string, days: number, over = {}): any => ({ id, audience, deadline: inDays(days), status: 'published', ...over })

describe('Picked for you', () => {
  const list = [o('both2', 'both', 2), o('startup9', 'startup', 9), o('developer1', 'developer', 1), o('startup5', 'startup', 5), o('startupClosed', 'startup', 4, { status: 'closed' }), o('startupPast', 'startup', -1)]
  it('puts their type first, then Both, soonest first, and never the other type or a closed one', () => {
    expect(picksFor(list, 'startup').map((x) => x.id)).toEqual(['startup5', 'startup9', 'both2'])
    expect(picksFor(list, 'developer').map((x) => x.id)).toEqual(['developer1', 'both2'])
  })
  it('shows at most three', () => {
    expect(picksFor([1, 2, 3, 4, 5].map((n) => o('s' + n, 'startup', n)), 'startup').map((x) => x.id)).toEqual(['s1', 's2', 's3'])
  })
  it('is empty for signed-out people and those who have not answered', () => expect(picksFor(list, null)).toEqual([]))
  it('leaves the list it was given alone', () => { picksFor(list, 'startup'); expect(list[0].id).toBe('both2') })
})

describe('who a listing is for, in an import', () => {
  it.each([['Startups', 'startup'], ['startup', 'startup'], ['Start-ups', 'startup'], ['developer', 'developer'], [' DEVELOPERS ', 'developer'], ['Devs', 'developer'], ['Both', 'both'], ['Startups and developers', 'both'], ['', 'both'], ['students', 'both'], [null, 'both']])(
    'reads %j as %s', (text, want) => expect(parseAudience(text)).toBe(want))
  it('reads a "For" column, and "By" still means the organiser', () => {
    const [a, b] = rowsToOpportunities(parseCSV('Title,By,For,Deadline\nGrant A,Partner,Startups,31/12/2027\nGrant B,Partner,,31/12/2027'))
    expect(a).toMatchObject({ title: 'Grant A', organiser: 'Partner', audience: 'startup' })
    expect(b.audience ?? 'both').toBe('both')
  })
  it.each(['Audience', 'Who it is for'])('also reads a column called %s', (head) => {
    expect(rowsToOpportunities(parseCSV(`Title,${head}\nGrant A,Developers`))[0].audience).toBe('developer')
  })
  it('reads a "For:" line in Markdown', () => {
    expect(markdownToOpportunities('## Grant A\nBy: Partner\nFor: Developers\nDeadline: 31/12/2027')[0]).toMatchObject({ organiser: 'Partner', audience: 'developer' })
  })
})

describe('saving', () => {
  beforeEach(async () => { await signInAs('admin', await makeAdmin()) })
  const saved = async () => (await q('select title, audience from opportunities order by title')).map((r) => [r.title, r.audience])
  it('keeps a valid choice and turns anything else into both', async () => {
    const base = { deadline: inDays(5), status: 'draft' as const }
    await saveOpportunityAction({ ...base, title: 'A', audience: 'startup' })
    await saveOpportunityAction({ ...base, title: 'B', audience: 'everyone' as any })
    await saveOpportunityAction({ ...base, title: 'C' })
    expect(await saved()).toEqual([['A', 'startup'], ['B', 'both'], ['C', 'both']])
  })
  it('an edit that does not mention it keeps what was chosen', async () => {
    const row = await makeOpp({ title: 'A', audience: 'developer' })
    await saveOpportunityAction({ id: row.id, title: 'A2', deadline: inDays(5), status: 'published' })
    expect(await saved()).toEqual([['A2', 'developer']])
  })
  it('an import keeps it', async () => {
    await importAction([{ title: 'A', deadline: inDays(5), audience: 'developer' }, { title: 'B', deadline: inDays(5) }])
    expect(await saved()).toEqual([['A', 'developer'], ['B', 'both']])
  })
})
