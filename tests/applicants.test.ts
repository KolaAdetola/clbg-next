import { beforeEach, describe, expect, it } from 'vitest'
import { updateApplicantAction, addApplicantAction, createResetLinkAction } from '@/app/admin/(panel)/applicants/actions'
import { GET as csv } from '@/app/admin/(panel)/applicants/export/route'
import { getApplicant, listApplicants, myApplications, opportunityCounts } from '@/lib/applicants'
import { answerClick, stuckClick } from '@/lib/clicks'
import { followUpMessage, whatsappTo } from '@/lib/people'
import { syncNotifications, unreadCount } from '@/lib/notifications'
import { inDays, makeAdmin, makeOpp, makeStudent, q, resetDb, signInAs } from './support/helpers'

let grant: any
beforeEach(async () => { await resetDb(); await signInAs('admin', await makeAdmin()); grant = await makeOpp({ title: 'Open Grant' }) })
const open = (s: any, o: any, daysAgo = 1) => q('insert into apply_clicks (student_id, opportunity_id, clicked_at) values ($1,$2,$3)', [s.id, o.id, inDays(-daysAgo)])
const ask = (s: any, o: any, stage = 'New', daysAgo = 1) => q('insert into help_requests (student_id, opportunity_id, stage, help, created_at) values ($1,$2,$3,$4,$5)', [s.id, o.id, stage, ['Pitch deck'], inDays(-daysAgo)])
const person = (name: string, over = {}) => makeStudent({ name, ...over })
const names = async (f = {}) => (await listApplicants(f)).map((a) => a.name)

it('shows one row each for someone who opened, someone who asked, and someone who did both', async () => {
  const [a, b, c] = [await person('Opened', { kind: 'developer' }), await person('Asked'), await person('Both')]
  await open(a, grant, 1); await ask(b, grant, 'New', 2); await open(c, grant, 3); await ask(c, grant, 'Helping', 3)
  const list = await listApplicants({})
  expect(list.map((x) => [x.name, !!x.clicked_at, x.stage, x.answer, !!x.request_id])).toEqual([
    ['Opened', true, null, null, false], ['Asked', false, 'New', null, true], ['Both', true, 'Helping', null, true]])
  expect(list[0]).toMatchObject({ kind: 'developer', title: 'Open Grant', help: [] })
})

describe('finding people', () => {
  beforeEach(async () => {
    const [none, sent, stuck, didnt, asked] = [await person('None', { kind: 'startup' }), await person('Sent', { kind: 'developer' }), await person('Stuck', { kind: 'startup' }), await person('Didnt'), await person('Asked', { kind: 'developer' })]
    for (const [i, s] of [none, sent, stuck, didnt].entries()) await open(s, grant, i + 1)
    await ask(asked, grant, 'New', 9)
    await answerClick(sent.id, grant.id, 'submitted'); await stuckClick(stuck.id, grant.id, ['Other'], 'The budget'); await answerClick(didnt.id, grant.id, 'didnt_apply')
  })
  it('puts stuck people first, then the newest', async () => expect(await names()).toEqual(['Stuck', 'None', 'Sent', 'Didnt', 'Asked']))
  it('filters by type', async () => {
    expect(await names({ type: 'startup' })).toEqual(['Stuck', 'None'])
    expect(await names({ type: 'developer' })).toEqual(['Sent', 'Asked'])
  })
  it('filters by answer; "none" is someone who opened it and has not said', async () => {
    expect(await names({ answer: 'none' })).toEqual(['None'])
    expect(await names({ answer: 'submitted' })).toEqual(['Sent'])
    expect(await names({ answer: 'stuck' })).toEqual(['Stuck'])
    expect(await names({ answer: 'didnt_apply' })).toEqual(['Didnt'])
  })
  it('filters by level and faculty, together with the others', async () => {
    await q("update students set level = '100', faculty = 'Law', department = 'Law' where name in ('None', 'Asked')")
    await q("update students set nile_student = false, level = null, faculty = null, department = null where name = 'Sent'")
    expect(await names({ level: '100' })).toEqual(['None', 'Asked'])
    expect(await names({ faculty: 'Engineering' })).toEqual(['Stuck', 'Didnt'])
    expect(await names({ level: '300', faculty: 'Law' })).toEqual([])
    expect(await names({ faculty: 'Law', type: 'developer' })).toEqual(['Asked'])
  })
  it('still filters by stage, help, opportunity and name', async () => {
    expect(await names({ stage: 'New' })).toEqual(['Stuck', 'Asked'])
    expect(await names({ help: 'Other' })).toEqual(['Stuck'])
    expect(await names({ opportunity: (await makeOpp()).id })).toEqual([])
    expect(await names({ q: 'did' })).toEqual(['Didnt'])
  })
  it('counts opened, submitted and stuck per opportunity', async () => {
    await makeOpp({ title: 'Nobody yet' })
    expect(await opportunityCounts()).toEqual([{ id: grant.id, title: 'Open Grant', clicked: 4, submitted: 1, stuck: 1 }])
  })
})

describe('one record', () => {
  it('opens by the request, or by the apply record when there is no request', async () => {
    const s = await person('Ada Obi')
    await open(s, grant)
    const [{ id }] = await listApplicants({})
    expect(await getApplicant(id)).toMatchObject({ name: 'Ada Obi', request_id: null, stage: null })
    await stuckClick(s.id, grant.id, ['Other'], 'The budget') // a link to the old address still works
    const after = await getApplicant(id)
    expect(after).toMatchObject({ stage: 'New', answer: 'stuck', stuck_note: 'The budget' })
    expect(await getApplicant(after!.request_id!)).toEqual(after)
  })
  it('makes a password link for someone who only opened an application', async () => {
    await open(await person('Ada Obi'), grant)
    const [{ id }] = await listApplicants({})
    expect(await createResetLinkAction(id)).toMatchObject({ ok: true, name: 'Ada Obi' })
  })
})

describe('when an exec sets the stage', () => {
  const setup = async () => {
    const s = await person('Ada Obi', { kind: 'startup', tracking_consent_at: inDays(-9) })
    await open(s, grant, 4); await stuckClick(s.id, grant.id, ['Other'], 'The budget')
    const [a] = await listApplicants({})
    let was = { stage: 'New', assigned_admin_id: '', notes: '' }
    const set = async (stage: string) => { const r = await updateApplicantAction(a.request_id!, { ...was, stage }, was); was = { ...was, stage }; return r }
    return { s, set, now: async () => (await listApplicants({}))[0].answer }
  }
  it.each(['Submitted', 'Won', 'Not selected'])('%s clears Stuck and settles the follow-up', async (stage) => {
    const { s, set, now } = await setup()
    expect(await now()).toBe('stuck')
    await set(stage)
    expect(await now()).toBe('submitted')
    expect((await myApplications(s.id))[0].answer).toBe('submitted')
    await syncNotifications(s.id)
    expect(await unreadCount(s.id)).toBe(0)
  })
  it('Helping leaves them stuck', async () => {
    const { set, now } = await setup()
    await set('Helping')
    expect(await now()).toBe('stuck')
  })
  it('taking Submitted back asks the person again', async () => {
    const { set, now } = await setup()
    await set('Submitted'); await set('Helping')
    expect(await now()).toBeNull()
  })
  it('answers nothing for someone who never opened the application', async () => {
    await ask(await person('Asked'), grant)
    const [a] = await listApplicants({})
    await updateApplicantAction(a.id, { stage: 'Won', assigned_admin_id: '', notes: '' }, { stage: 'New', assigned_admin_id: '', notes: '' })
    expect((await listApplicants({}))[0]).toMatchObject({ stage: 'Won', clicked_at: null, answer: 'submitted' })
    expect(await q('select 1 from apply_clicks')).toEqual([])
  })
})

describe('when the record changed after an exec opened it', () => {
  const was = { stage: 'New', assigned_admin_id: '', notes: '' }
  const setup = async () => {
    const s = await person('Ada Obi', { kind: 'startup' })
    await open(s, grant); await ask(s, grant)
    const id = (await listApplicants({}))[0].request_id!
    return { s, id, now: async () => { const a = (await getApplicant(id))!; return [a.stage, a.answer, a.assigned_admin_id, a.notes] } }
  }
  it('saving a note keeps the Submitted the person gave meanwhile, and tells the exec', async () => {
    const { s, id, now } = await setup()
    await answerClick(s.id, grant.id, 'submitted')
    expect(await updateApplicantAction(id, { ...was, notes: 'Called them' }, was)).toEqual({ ok: true, saved: { stage: 'Submitted', assigned_admin_id: '', notes: 'Called them' } })
    expect(await now()).toEqual(['Submitted', 'submitted', null, 'Called them'])
  })
  it("two execs changing different things keep each other's work", async () => {
    const { id, now } = await setup(), exec = (await makeAdmin()).id
    await updateApplicantAction(id, { ...was, assigned_admin_id: exec }, was)
    expect((await updateApplicantAction(id, { ...was, notes: 'Second exec' }, was)).ok).toBe(true)
    expect(await now()).toEqual(['New', null, exec, 'Second exec'])
  })
  it.each([
    ['notes', { notes: 'First exec' }, { notes: 'Second exec' }],
    ['stage', { stage: 'Won' }, { stage: 'Helping', notes: 'Second exec' }],
  ])('refuses to overwrite newer %s, and saves nothing', async (_what, first, second) => {
    const { id, now } = await setup()
    await updateApplicantAction(id, { ...was, ...first }, was)
    const before = await now(), r = await updateApplicantAction(id, { ...was, ...second }, was)
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/changed after you opened it.*nothing was saved/) })
    expect(await now()).toEqual(before)
  })
  it('refuses to overwrite a newer exec', async () => {
    const { id, now } = await setup(), [a, b] = [(await makeAdmin()).id, (await makeAdmin()).id]
    await updateApplicantAction(id, { ...was, assigned_admin_id: a }, was)
    expect((await updateApplicantAction(id, { ...was, assigned_admin_id: b }, was)).ok).toBe(false)
    expect((await now())[2]).toBe(a)
  })
  it('accepts a stage the record already moved to', async () => {
    const { s, id, now } = await setup()
    await answerClick(s.id, grant.id, 'submitted')
    expect((await updateApplicantAction(id, { ...was, stage: 'Submitted', notes: 'They told me' }, was)).ok).toBe(true)
    expect(await now()).toEqual(['Submitted', 'submitted', null, 'They told me'])
  })
  it('refuses a form that does not say what it was opened with', async () => {
    const { id, now } = await setup()
    expect((await updateApplicantAction(id, { ...was, stage: 'Won' }, undefined as any)).ok).toBe(false)
    expect((await now())[0]).toBe('New')
  })
})

it('works for someone added by hand with no type, consent or number', async () => {
  expect(await addApplicantAction({ name: 'By Hand', email: 'hand@test.local', whatsapp: '', opportunity_id: grant.id, applicant_type: 'student', team_name: '', idea: '', help: [] })).toEqual({ ok: true })
  expect((await listApplicants({}))[0]).toMatchObject({ name: 'By Hand', kind: null, whatsapp: null, consent_at: null, clicked_at: null, answer: null, source: 'manual' })
  expect((await csv(new Request('https://site.test/admin/applicants/export'))).status).toBe(200)
})

describe('the CSV', () => {
  const read = async (query = '') => (await (await csv(new Request('https://site.test/admin/applicants/export' + query))).text()).replace('\uFEFF', '').split('\r\n')
  it('has Type, Opened on, Answer and Stuck on, and keeps names from running as formulas', async () => {
    const s = await person('=HYPERLINK("x")', { kind: 'startup' })
    await open(s, grant); await q(`update apply_clicks set clicked_at = '2026-12-20T10:00:00Z'`); await stuckClick(s.id, grant.id, ['Other'], '=1+1')
    const [head, row] = await read()
    expect(head.split(',')).toEqual(expect.arrayContaining(['Type', 'Opened on', 'Answer', 'Stuck on']))
    expect(row).toContain(`"'=HYPERLINK(""x"")"`)
    expect(row).toContain('Startup,Open Grant,')
    expect(row).toContain(`20 December 2026,Stuck,'=1+1`)
  })
  it('has the email, level, faculty and department of each person', async () => {
    await open(await person('Student', { email: 'ada@test.local', level: 'Postgraduate', faculty: 'Science', department: '=Physics' }), grant, 1)
    await open(await person('Visitor', { email: 'bo@test.local', nile_student: false, level: null, faculty: null, department: null }), grant, 2)
    await open(await person('Before', { email: 'cy@test.local', nile_student: null, level: null, faculty: null, department: null }), grant, 3)
    const [head, ...rows] = (await read()).map((r) => r.split(','))
    const at = ['Email', 'Nile student', 'Level', 'Faculty', 'Department'].map((h) => head.indexOf(h))
    expect(rows.map((r) => at.map((i) => r[i]))).toEqual([
      ['ada@test.local', 'Yes', 'Postgraduate', 'Science', "'=Physics"], ['bo@test.local', 'No', '', '', ''], ['cy@test.local', 'Not asked yet', '', '', '']])
  })
  it('uses the same filters as the page', async () => {
    await open(await person('Law', { faculty: 'Law', department: 'Law', level: '500' }), await makeOpp())
    expect((await read('?faculty=Law&level=500')).slice(1).map((r) => r.split(',')[0])).toEqual(['Law'])
    await q("delete from students where name = 'Law'")
    await open(await person('One', { kind: 'startup' }), grant); await open(await person('Two', { kind: 'developer' }), grant)
    expect((await read('?type=developer')).slice(1).map((r) => r.split(',')[0])).toEqual(['Two'])
    expect((await read('?answer=none')).length).toBe(3)
    expect((await read('?answer=stuck')).length).toBe(1)
  })
})

describe('the ready WhatsApp message', () => {
  const asks = 'Hello Ada, this is Collective Labs. How did your application go for "Open Grant"?'
  const helps = 'Hello Ada, this is Collective Labs, about your request for help with "Open Grant".'
  it('asks how it went', () => expect(followUpMessage('Ada Obi', 'Open Grant')).toBe(asks))
  // opened, help stage, answer
  it.each([
    [true, null, null, asks], [true, null, 'didnt_apply', asks], [true, 'Submitted', 'submitted', asks],
    [true, 'New', null, helps], [true, 'Helping', null, helps], [true, 'New', 'stuck', helps], [false, 'New', null, helps],
  ] as const)('opened %s, help request %s, answer %s', (opened, stage, answer, text) => {
    const link = whatsappTo({ whatsapp: '2348031234567', name: 'Ada Obi', title: 'Open Grant', clicked_at: opened ? inDays(-4) : null, stage, answer })
    expect(new URL(link!).searchParams.get('text')).toBe(text)
  })
})
