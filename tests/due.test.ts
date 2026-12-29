import { beforeEach, describe, expect, it } from 'vitest'
import { markReadAction } from '@/app/account/actions'
import { claimDue, listNotifications, syncNotifications, unreadCount } from '@/lib/notifications'
import { sendAll } from '@/lib/push'
import { messageFor } from '@/lib/push-text'
import { failPush, inDays, makeOpp, makeStudent, q, resetDb, sent, signInAs } from './support/helpers'

const HOUR = 1 / 24
const ALL = ['follow_up', 'deadline', 'new_opportunity'] as any
const person = (over = {}) => makeStudent({ kind: 'startup', tracking_consent_at: inDays(-20), ...over })
const device = (s: any, name: string, days = -30) => q('insert into push_subscriptions (student_id, endpoint, p256dh, auth, created_at) values ($1,$2,$3,$4,$5)', [s.id, `https://fcm.googleapis.com/${name}`, 'B'.repeat(87), 'a'.repeat(22), inDays(days)])
const devices = async () => (await q('select endpoint from push_subscriptions order by endpoint')).map((d) => d.endpoint.split('/').pop())
const old = { published_at: inDays(-30) } // from before they agreed, so it is never announced as new
const opened = async (s: any, hoursAgo: number, over = {}, click = {}) => {
  const o = await makeOpp({ ...old, ...over }), c = { answer: null, ...click }
  await q('insert into apply_clicks (student_id, opportunity_id, clicked_at, answer) values ($1,$2,$3,$4)', [s.id, o.id, inDays(-hoursAgo * HOUR), c.answer])
  return o
}
const ask = (s: any, id: string, stage: string) => q('insert into help_requests (student_id, opportunity_id, stage) values ($1,$2,$3)', [s.id, id, stage])
const claimed = async (kinds = ALL, ids: string[] | null = null) => (await claimDue(kinds, ids)).map((d) => `${d.kind}: ${d.title}`).sort()

let me: any
beforeEach(async () => { await resetDb(); me = await person(); await signInAs('student', me) })

describe('the phone and the bell agree', () => {
  it('sends exactly the unread bell items, leaving out listings that are no longer open', async () => {
    await device(me, 'a')
    await opened(me, 80, { title: 'Ask' })
    await opened(me, 1, { title: 'Soon', deadline: inDays(1) })
    await makeOpp({ title: 'New', published_at: inDays(-1) })
    await opened(me, 80, { title: 'Ask, closed since', status: 'closed' })
    // settled before the bell was brought up to date
    await opened(me, 80, { title: 'Answered' }, { answer: 'didnt_apply' })
    await opened(me, 1, { title: 'Submitted', deadline: inDays(1) }, { answer: 'submitted' })
    // settled or changed after it
    const later = {
      answered: await opened(me, 80, { title: 'Answered since' }), won: await opened(me, 80, { title: 'Won since' }),
      drafted: await opened(me, 1, { title: 'Drafted since', deadline: inDays(1) }), submitted: await opened(me, 1, { title: 'Submitted since', deadline: inDays(1) }),
      closed: await opened(me, 1, { title: 'Closed since', deadline: inDays(1) }), past: await opened(me, 1, { title: 'Past since', deadline: inDays(1) }),
      newClosed: await makeOpp({ title: 'New, closed since', published_at: inDays(-1) }),
    }
    await syncNotifications(null)
    await q(`update apply_clicks set answer = 'didnt_apply' where opportunity_id = $1`, [later.answered.id])
    await ask(me, later.won.id, 'Won')
    await q(`update opportunities set status = 'draft' where id = $1`, [later.drafted.id])
    await q(`update apply_clicks set answer = 'submitted' where opportunity_id = $1`, [later.submitted.id])
    await q(`update opportunities set status = 'closed' where id = any($1)`, [[later.closed.id, later.newClosed.id]])
    await q('update opportunities set deadline = $2 where id = $1', [later.past.id, inDays(-HOUR)])

    const want = ['deadline: Soon', 'follow_up: Ask', 'follow_up: Ask, closed since', 'new_opportunity: New']
    // the bell also counts three that are no longer open; it shows them as closed
    expect(await unreadCount(me.id)).toBe(want.length + 3)
    expect(await claimed()).toEqual(want)
  })
  it('leaves out what was already read in the bell', async () => {
    await device(me, 'a')
    await opened(me, 80)
    await syncNotifications(me.id); await markReadAction()
    expect(await claimed()).toEqual([])
  })
  it('sends nothing from before the device was turned on, though the bell still shows it', async () => {
    await opened(me, 80, { title: 'Due 8 hours ago' })
    await device(me, 'a', -7 * HOUR)
    await opened(me, 74, { title: 'Due 2 hours ago' })
    await syncNotifications(null)
    expect(await claimed()).toEqual(['follow_up: Due 2 hours ago'])
    expect(await unreadCount(me.id)).toBe(2)
  })
  it('leaves out people with no device, and their bell keeps the item', async () => {
    await opened(me, 80)
    await syncNotifications(null)
    expect(await claimed()).toEqual([])
    expect(await unreadCount(me.id)).toBe(1)
    expect((await q('select pushed_at from notifications'))[0].pushed_at).toBeNull()
  })
  it('gives each item out once, also at the same moment', async () => {
    await device(me, 'a')
    await opened(me, 80, { title: 'Ask' })
    await syncNotifications(null)
    const both = await Promise.all([claimed(), claimed()])
    expect(both.flat()).toEqual(['follow_up: Ask'])
    expect(await claimed()).toEqual([])
  })
  it('claims only the kinds and listings it is asked for', async () => {
    await device(me, 'a')
    await opened(me, 80, { title: 'Ask' })
    const a = await makeOpp({ title: 'A', published_at: inDays(-1) }); await makeOpp({ title: 'B', published_at: inDays(-1) })
    await syncNotifications(null)
    expect(await claimed(['new_opportunity'], [a.id])).toEqual(['new_opportunity: A'])
    expect(await claimed(['follow_up', 'deadline'])).toEqual(['follow_up: Ask'])
    expect(await claimed()).toEqual(['new_opportunity: B'])
  })
  it('sends a deadline again when it was moved later and is near again', async () => {
    await device(me, 'a')
    const o = await opened(me, 60, { title: 'Moved', deadline: inDays(1) })
    await syncNotifications(null)
    expect(await claimed(['deadline'])).toEqual(['deadline: Moved'])
    await q('update opportunities set deadline = $2 where id = $1', [o.id, inDays(1.5)])
    await syncNotifications(null)
    expect(await claimed(['deadline'])).toEqual(['deadline: Moved'])
    await syncNotifications(null)
    expect(await claimed(['deadline'])).toEqual([])
  })
  it('brings the bell up to date for everyone at once', async () => {
    const other = await person({ kind: 'developer' })
    await makeOpp({ title: 'For startups', audience: 'startup', published_at: inDays(-1) })
    await makeOpp({ title: 'For developers', audience: 'developer', published_at: inDays(-1) })
    await syncNotifications(null)
    expect((await listNotifications(me.id)).map((n) => n.title)).toEqual(['For startups'])
    expect((await listNotifications(other.id)).map((n) => n.title)).toEqual(['For developers'])
  })
})

describe('the message', () => {
  const now = new Date('2027-01-04T08:30:00Z') // a Monday, 9:30 in Lagos
  const item = (over: any = {}) => ({
    id: 'n1', student_id: 's', kind: 'deadline', opportunity_id: 'o1', title: 'Open Grant', deadline: '2027-01-05T22:59:00Z',
    clicked_at: '2027-01-01T10:00:00Z', created_at: '2027-01-03T22:59:00Z', student_kind: 'startup', ...over,
  }) as any
  const msg = (...items: any[]) => messageFor(items, now)

  it('one new opportunity', () => {
    expect(msg(item({ kind: 'new_opportunity', deadline: '2027-01-15T22:59:00Z' }))).toMatchObject({ title: 'Open Grant', body: 'A new opportunity for startups. Closes Friday 15 January.', url: '/o/o1' })
    expect(msg(item({ kind: 'new_opportunity', student_kind: 'developer' })).body).toBe('A new opportunity for developers. Closes tomorrow.')
  })
  it('several new opportunities', () => {
    const n = (i: number) => item({ kind: 'new_opportunity', opportunity_id: 'o' + i, title: 'Grant ' + i })
    expect(msg(n(1), n(2))).toMatchObject({ title: '2 new opportunities for startups', body: 'Grant 1 and Grant 2.', url: '/account/opportunities' })
    expect(msg(n(1), n(2), n(3), n(4)).body).toBe('Grant 1, Grant 2 and 2 more.')
  })
  it.each([
    ['2027-01-04T22:59:00Z', 'Open Grant closes today'],
    ['2027-01-05T22:59:00Z', 'Open Grant closes tomorrow'],
    ['2027-01-06T08:00:00Z', 'Open Grant closes on Wednesday'],
    ['2027-01-04T23:30:00Z', 'Open Grant closes tomorrow'], // already Tuesday in Lagos
  ])('a deadline at %s', (deadline, title) => {
    expect(msg(item({ deadline }))).toMatchObject({ title, body: 'You opened this application and have not marked it as submitted.', url: '/o/o1' })
  })
  it('one question', () => {
    expect(msg(item({ kind: 'follow_up' }))).toMatchObject({ title: 'How did it go?', body: 'You opened Open Grant on Friday 1 January.', url: '/account/notifications' })
  })
  it('several things due: deadlines first, then questions', () => {
    const all = [item({ kind: 'follow_up', opportunity_id: 'o2', title: 'Pitch Night' }), item(), item({ kind: 'follow_up', opportunity_id: 'o3', title: 'Hackathon' })]
    expect(msg(...all)).toMatchObject({ title: '3 applications need a look', body: 'Open Grant closes tomorrow. How did Pitch Night go? And 1 more.', url: '/account/notifications' })
    expect(msg(all[0], all[1]).body).toBe('Open Grant closes tomorrow. How did Pitch Night go?')
  })
  it('one application with both a deadline and a question gets the deadline message', () => {
    expect(msg(item({ kind: 'follow_up' }), item()).title).toBe('Open Grant closes tomorrow')
  })
  it('is held for 2 days at most, and never past the deadline', () => {
    expect(msg(item({ kind: 'follow_up' })).ttl).toBe(2 * 86400)
    expect(msg(item({ kind: 'new_opportunity', deadline: '2027-03-01T22:59:00Z' })).ttl).toBe(2 * 86400)
    expect(msg(item({ deadline: '2027-01-04T10:30:00Z' })).ttl).toBe(2 * 3600)
  })
  it('replaces an earlier message about the same thing, and no other', () => {
    expect(msg(item()).tag).toBe(msg(item()).tag)
    expect(msg(item()).tag).not.toBe(msg(item({ kind: 'follow_up' })).tag)
    expect(msg(item()).tag).not.toBe(msg(item({ opportunity_id: 'o2' })).tag)
  })
  it('stays small with very long titles', () => {
    const long = Array.from({ length: 9 }, (_, i) => item({ kind: 'new_opportunity', opportunity_id: 'o' + i, title: 'Ế'.repeat(200) }))
    expect(new TextEncoder().encode(JSON.stringify(msg(...long))).length).toBeLessThan(2500)
    expect(msg(item({ title: 'A'.repeat(200) })).title).toMatch(/^A{20,}\u2026 closes tomorrow$/)
  })
})

describe('sending', () => {
  const due = async () => { await syncNotifications(null); return claimDue(ALL, null) }

  it('sends one message per person to each of their devices, encrypted for that device', async () => {
    await device(me, 'phone'); await device(me, 'laptop')
    await opened(me, 80, { title: 'One' }); await opened(me, 80, { title: 'Two' })
    expect(await sendAll(await due())).toEqual({ people: 1, sent: 2, failed: 0, removed: 0 })
    expect(sent().map((m) => [m.endpoint.split('/').pop(), m.title]).sort()).toEqual([['laptop', '2 applications need a look'], ['phone', '2 applications need a look']])
    expect(sent()[0]).toMatchObject({ keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) }, options: { TTL: 172800, timeout: 10000, vapidDetails: { subject: 'https://site.test', publicKey: 'test-public-key', privateKey: 'test-private-key' } } })
  })
  it('a device turned on later gets only what came after it', async () => {
    await device(me, 'phone'); await opened(me, 80, { title: 'Due 8 hours ago' })
    await device(me, 'laptop', -7 * HOUR); await opened(me, 74, { title: 'Due 2 hours ago' })
    await sendAll(await due())
    const to = (n: string) => sent().find((m) => m.endpoint.endsWith(n))!
    expect(to('phone').title).toBe('2 applications need a look')
    expect(to('laptop').body).toMatch(/^You opened Due 2 hours ago on /)
  })
  it.each([404, 410])('removes a device the push service says is gone (%i), and still sends to the others', async (status) => {
    await device(me, 'gone'); await device(me, 'phone')
    await opened(me, 80)
    failPush(status, 'gone')
    expect(await sendAll(await due())).toEqual({ people: 1, sent: 1, failed: 0, removed: 1 })
    expect(await devices()).toEqual(['phone'])
  })
  it.each([500, 429, 403, 0])('keeps a device when sending fails for another reason (%i)', async (status) => {
    await device(me, 'phone')
    await opened(me, 80)
    failPush(status)
    expect(await sendAll(await due())).toEqual({ people: 1, sent: 0, failed: 1, removed: 0 })
    expect(await devices()).toEqual(['phone'])
  })
  it('sends to many people', async () => {
    for (let i = 0; i < 45; i++) { const s = await person(); await device(s, 'p' + i); await opened(s, 80) }
    expect(await sendAll(await due())).toEqual({ people: 45, sent: 45, failed: 0, removed: 0 })
    expect(new Set(sent().map((m) => m.endpoint)).size).toBe(45)
  })
  it('has nothing to do for an empty list', async () => {
    expect(await sendAll([])).toEqual({ people: 0, sent: 0, failed: 0, removed: 0 })
  })
})
