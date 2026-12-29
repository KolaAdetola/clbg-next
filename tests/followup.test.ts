import { beforeEach, describe, expect, it } from 'vitest'
import { saveOpportunityAction } from '@/app/actions'
import { answerAction, deleteAccountAction, markReadAction, markSubmittedAction, stuckAction } from '@/app/account/actions'
import bcrypt from 'bcryptjs'
import { myApplications } from '@/lib/applicants'
import { listNotifications, syncNotifications, unreadCount } from '@/lib/notifications'
import { inDays, makeAdmin, makeOpp, makeStudent, q, resetDb, signInAs } from './support/helpers'

const HOUR = 1 / 24
let me: any
beforeEach(async () => {
  await resetDb()
  // agreed long ago, so only listings made with a later publish date count as new
  me = await makeStudent({ kind: 'startup', tracking_consent_at: inDays(-20), password_hash: bcrypt.hashSync('password-1', 4) })
  await signInAs('student', me)
})
const opened = async (hoursAgo: number, over = {}) => {
  const o = await makeOpp({ published_at: inDays(-30), ...over })
  await q('insert into apply_clicks (student_id, opportunity_id, clicked_at) values ($1, $2, $3)', [me.id, o.id, inDays(-hoursAgo * HOUR)])
  return o
}
const bell = async () => { await syncNotifications(me.id); return (await listNotifications(me.id)).map((n) => `${n.kind}: ${n.title}`) }
const click = async (id: string) => (await q('select answer, answered_at, stuck_note from apply_clicks where opportunity_id = $1', [id]))[0]
const request = async (id: string) => (await q('select stage, help, notes, idea, applicant_type, source from help_requests where opportunity_id = $1', [id]))[0]
const ask = (id: string, over: Record<string, unknown> = {}) => {
  const r = { stage: 'New', help: ['Pitch deck'], notes: null, assigned_admin_id: null, ...over }
  return q('insert into help_requests (student_id, opportunity_id, stage, help, notes, assigned_admin_id) values ($1,$2,$3,$4,$5,$6)', [me.id, id, r.stage, r.help, r.notes, r.assigned_admin_id])
}

describe('"How did it go?" in the bell', () => {
  it('comes 3 days after the application was opened, not before', async () => {
    await opened(71, { title: 'Early' })
    expect(await bell()).toEqual([])
    await opened(73, { title: 'Due' })
    expect(await bell()).toEqual(['follow_up: Due'])
  })
  it('comes once, however many pages are loaded, also at the same moment', async () => {
    await opened(73, { title: 'Due' })
    await Promise.all([syncNotifications(me.id), syncNotifications(me.id)])
    expect(await bell()).toEqual(['follow_up: Due'])
  })
  it('still comes after the listing has closed', async () => {
    await opened(73, { title: 'Shut', status: 'closed' })
    expect(await bell()).toEqual(['follow_up: Shut'])
  })
  it('is not asked once answered', async () => {
    const o = await opened(73)
    await answerAction(o.id, 'didnt_apply')
    expect(await bell()).toEqual([])
  })
  it.each(['Submitted', 'Won', 'Not selected'])('is not asked when Collective Labs already has them as %s', async (stage) => {
    await ask((await opened(73)).id, { stage })
    expect(await bell()).toEqual([])
  })
  it('is still asked while Collective Labs is helping', async () => {
    await ask((await opened(73, { title: 'Due' })).id, { stage: 'Helping' })
    expect(await bell()).toEqual(['follow_up: Due'])
  })
})

describe('the deadline reminder', () => {
  it('comes within 2 days of the deadline, not before', async () => {
    await opened(1, { title: 'Later', deadline: inDays(49 * HOUR) })
    expect(await bell()).toEqual([])
    await opened(1, { title: 'Soon', deadline: inDays(47 * HOUR) })
    expect(await bell()).toEqual(['deadline: Soon'])
  })
  it('is only for applications they opened', async () => {
    await makeOpp({ deadline: inDays(1), published_at: inDays(-30) })
    expect(await bell()).toEqual([])
  })
  it('does not come after Submitted, or once the listing is closed or past', async () => {
    const o = await opened(1, { deadline: inDays(1) })
    await answerAction(o.id, 'submitted')
    await opened(1, { deadline: inDays(1), status: 'closed' })
    await opened(1, { deadline: inDays(-1) })
    await ask((await opened(1, { deadline: inDays(1) })).id, { stage: 'Submitted' })
    expect(await bell()).toEqual([])
  })
  it('comes again when the deadline is moved later, once the new one is near', async () => {
    const o = await opened(60, { deadline: inDays(1) })
    const unread = async () => { await syncNotifications(me.id); return unreadCount(me.id) }
    const move = (days: number) => q('update opportunities set deadline = $2 where id = $1', [o.id, inDays(days)])
    expect(await unread()).toBe(1)
    await markReadAction()
    expect(await unread()).toBe(0)
    await move(15)
    expect(await unread()).toBe(0)
    await move(1.5)
    expect(await unread()).toBe(1)
    await markReadAction()
    expect(await unread()).toBe(0)
    expect(await bell()).toHaveLength(1)
  })
})

describe('new opportunities', () => {
  it('announces listings for their type or Both, published after they agreed', async () => {
    await makeOpp({ title: 'Mine', audience: 'startup', published_at: inDays(-2) })
    await makeOpp({ title: 'Everyone', audience: 'both', published_at: inDays(-1) })
    expect(await bell()).toEqual(['new_opportunity: Everyone', 'new_opportunity: Mine'])
  })
  it('leaves out the other type, drafts, closed ones and anything published before they agreed', async () => {
    await makeOpp({ audience: 'developer', published_at: inDays(-1) })
    await makeOpp({ status: 'draft', published_at: null })
    await makeOpp({ status: 'closed', published_at: inDays(-1) })
    await makeOpp({ deadline: inDays(-1), published_at: inDays(-2) })
    await makeOpp({ published_at: inDays(-21) })
    expect(await bell()).toEqual([])
  })
  it('does not announce an old listing again when it is edited', async () => {
    const o = await makeOpp({ title: 'Old', published_at: inDays(-30) })
    await signInAs('admin', await makeAdmin())
    expect(await saveOpportunityAction({ id: o.id, title: 'Old, new title', deadline: inDays(9), status: 'published' })).toEqual({ ok: true })
    expect(await bell()).toEqual([])
  })
  it('says nothing to someone who has not agreed yet', async () => {
    me = await makeStudent()
    await makeOpp({ published_at: inDays(-1) })
    expect(await bell()).toEqual([])
  })
})

describe('Submitted is one fact', () => {
  it.each(['New', 'Helping'])('answering Submitted moves a %s help request to Submitted', async (stage) => {
    const o = await opened(1)
    await ask(o.id, { stage, notes: 'Private' })
    expect(await answerAction(o.id, 'submitted')).toEqual({ ok: true })
    expect(await click(o.id)).toMatchObject({ answer: 'submitted', answered_at: expect.any(Date) })
    expect(await request(o.id)).toMatchObject({ stage: 'Submitted', notes: 'Private' })
  })
  it('marking the help request Submitted answers the follow-up', async () => {
    const o = await opened(73)
    await ask(o.id)
    const [{ id }] = await q('select id from help_requests')
    expect(await markSubmittedAction(id)).toEqual({ ok: true })
    expect((await click(o.id)).answer).toBe('submitted')
    expect(await bell()).toEqual([])
  })
  it.each([[false, 'New'], [true, 'Helping']])('changing the answer back reopens the request (exec assigned: %s)', async (assigned, stage) => {
    const o = await opened(1)
    await ask(o.id, { stage: 'Submitted', assigned_admin_id: assigned ? (await makeAdmin()).id : null })
    await answerAction(o.id, 'submitted')
    await answerAction(o.id, 'didnt_apply')
    expect((await request(o.id)).stage).toBe(stage)
  })
  it.each(['Won', 'Not selected'])('a result of %s can no longer be changed by the applicant', async (stage) => {
    const o = await opened(1)
    await ask(o.id, { stage })
    expect((await answerAction(o.id, 'didnt_apply')).ok).toBe(false)
    expect((await stuckAction(o.id, { help: ['Pitch deck'], note: '' })).ok).toBe(false)
    expect((await request(o.id)).stage).toBe(stage)
    expect((await click(o.id)).answer).toBeNull()
  })
})

describe('Stuck', () => {
  it('creates a help request with what they need', async () => {
    const o = await opened(1)
    expect(await stuckAction(o.id, { help: ['Pitch deck'], note: 'Slide 3' })).toEqual({ ok: true })
    expect(await request(o.id)).toMatchObject({ stage: 'New', help: ['Pitch deck'], applicant_type: 'startup', source: 'student' })
    expect(await click(o.id)).toMatchObject({ answer: 'stuck', stuck_note: 'Slide 3' })
  })
  it('needs at least one kind of help from the list', async () => {
    const o = await opened(1)
    expect((await stuckAction(o.id, { help: [], note: 'x' })).error).toMatch(/at least one/)
    expect((await stuckAction(o.id, { help: ['Money'], note: 'x' })).error).toMatch(/at least one/)
    expect((await click(o.id)).answer).toBeNull()
    expect(await request(o.id)).toBeUndefined()
  })
  it('adds to an existing request instead of failing', async () => {
    const o = await opened(1)
    await ask(o.id, { stage: 'Helping', help: ['Pitch deck', 'Other'], notes: 'Private' })
    expect(await stuckAction(o.id, { help: ['The application form', 'Pitch deck'], note: '' })).toEqual({ ok: true })
    expect(await request(o.id)).toMatchObject({ stage: 'Helping', help: ['Pitch deck', 'Other', 'The application form'], notes: 'Private' })
  })
  it.each([[{ status: 'closed' }], [{ deadline: inDays(-1) }]])('is refused on a listing that is no longer open %j', async (over) => {
    const o = await opened(73, over)
    expect((await stuckAction(o.id, { help: ['Pitch deck'], note: '' })).ok).toBe(false)
    expect((await click(o.id)).answer).toBeNull()
    expect(await request(o.id)).toBeUndefined()
  })
})

describe('nobody else can answer', () => {
  it('for a listing they never opened', async () => {
    const o = await makeOpp()
    expect((await answerAction(o.id, 'submitted')).ok).toBe(false)
    expect((await stuckAction(o.id, { help: ['Pitch deck'], note: '' })).ok).toBe(false)
    expect(await request(o.id)).toBeUndefined()
  })
  it('for another person', async () => {
    const o = await opened(1)
    await signInAs('student', await makeStudent())
    expect((await answerAction(o.id, 'submitted')).ok).toBe(false)
    expect((await click(o.id)).answer).toBeNull()
  })
  it('with an answer that is not on the list', async () => {
    const o = await opened(1)
    for (const a of ['stuck', 'won', '', null]) expect((await answerAction(o.id, a as any)).ok).toBe(false)
    expect((await click(o.id)).answer).toBeNull()
  })
})

describe('the bell', () => {
  it('counts what is unread; reading clears the count and keeps the history', async () => {
    await opened(73, { title: 'Due' })
    await makeOpp({ title: 'New one', published_at: inDays(-1) })
    await syncNotifications(me.id)
    expect(await unreadCount(me.id)).toBe(2)
    await markReadAction()
    expect(await unreadCount(me.id)).toBe(0)
    expect(await bell()).toEqual(['follow_up: Due', 'new_opportunity: New one'])
    expect(await unreadCount(me.id)).toBe(0)
  })
  it('stops counting a question that was answered elsewhere', async () => {
    const o = await opened(73, { deadline: inDays(1) })
    await syncNotifications(me.id)
    expect(await unreadCount(me.id)).toBe(2)
    await answerAction(o.id, 'submitted')
    expect(await unreadCount(me.id)).toBe(0)
  })
  it('stops counting it when the help request was marked Submitted instead', async () => {
    const o = await opened(73)
    await ask(o.id)
    await syncNotifications(me.id)
    expect(await unreadCount(me.id)).toBe(1)
    await markSubmittedAction((await q('select id from help_requests'))[0].id)
    expect(await unreadCount(me.id)).toBe(0)
  })
  it('shows only their own', async () => {
    await opened(73)
    await syncNotifications(me.id)
    const other = await makeStudent()
    expect([await unreadCount(other.id), await listNotifications(other.id)]).toEqual([0, []])
  })
  it('leaves out a listing taken back to draft, in the list and in the count', async () => {
    const o = await opened(73)
    await syncNotifications(me.id)
    await q(`update opportunities set status = 'draft' where id = $1`, [o.id])
    expect([await unreadCount(me.id), await listNotifications(me.id)]).toEqual([0, []])
  })
})

it('My applications has one row per opportunity, opened, asked for or both, open ones first', async () => {
  await opened(1, { title: 'Closed', status: 'closed', deadline: inDays(1) })
  await opened(1, { title: 'Opened', deadline: inDays(8) })
  await ask((await makeOpp({ title: 'Asked', deadline: inDays(3) })).id)
  await ask((await opened(1, { title: 'Both', deadline: inDays(5) })).id)
  const list = await myApplications(me.id)
  expect(list.map((r) => [r.title, !!r.clicked_at, r.stage])).toEqual([['Asked', false, 'New'], ['Both', true, 'New'], ['Opened', true, null], ['Closed', true, null]])
})

it('deleting the account deletes its apply records and bell items', async () => {
  await opened(73)
  await syncNotifications(me.id)
  expect((await deleteAccountAction('password-1')).ok).toBe(true)
  expect(await q('select 1 from apply_clicks union all select 1 from notifications')).toEqual([])
})
