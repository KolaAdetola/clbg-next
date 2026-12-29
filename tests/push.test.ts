import { beforeEach, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import { deleteAccountAction, studentSignInAction, studentSignOutAction, turnOffAction, turnOnAction } from '@/app/account/actions'
import { deviceIsOn } from '@/lib/push'
import { NOT_ASKED, inDays, jar, makeStudent, phone, q, resetDb, runSchemaAgain, signInAs } from './support/helpers'

const person = (over = {}) => makeStudent({ kind: 'startup', tracking_consent_at: inDays(-20), password_hash: bcrypt.hashSync('password-1', 4), ...over })
const devices = async () => (await q('select student_id, endpoint from push_subscriptions order by endpoint')).map((d) => [d.student_id, d.endpoint.split('/').pop()])

let me: any
beforeEach(async () => { await resetDb(); me = await person(); await signInAs('student', me) })

describe('turning on notifications', () => {
  it('saves one row, also when tapped twice', async () => {
    expect(await deviceIsOn(me.id)).toBe(false)
    expect(await turnOnAction(phone('a'))).toEqual({ ok: true })
    expect(await turnOnAction(phone('a'))).toEqual({ ok: true })
    expect(await devices()).toEqual([[me.id, 'a']])
    expect(await deviceIsOn(me.id)).toBe(true)
  })
  it.each(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'wns2-par02p.notify.windows.com'])('accepts %s', async (host) => {
    expect(await turnOnAction({ ...phone('a'), endpoint: `https://${host}/x/a` })).toEqual({ ok: true })
  })
  it.each(['http://fcm.googleapis.com/x', 'https://evil.test/x', 'https://fcm.googleapis.com.evil.test/x', 'https://evilgoogleapis.com/x', 'https://user@evil.test/fcm.googleapis.com', 'https://fcm.googleapis.com:8443/x', 'nonsense', '', null])(
    'refuses %j, which is not a push service', async (endpoint) => {
      expect((await turnOnAction({ ...phone('a'), endpoint } as any)).ok).toBe(false)
      expect(await devices()).toEqual([])
    })
  it.each([[{ p256dh: '', auth: '' }], [{ p256dh: 'short', auth: 'a'.repeat(22) }], [{ p256dh: '<'.repeat(87), auth: 'a'.repeat(22) }], [undefined]])('refuses keys like %j', async (keys) => {
    expect((await turnOnAction({ ...phone('a'), keys } as any)).ok).toBe(false)
    expect(await devices()).toEqual([])
  })
  it('works for an account that has not been asked for its level and faculty yet', async () => {
    await signInAs('student', await person(NOT_ASKED))
    expect(await turnOnAction(phone('a'))).toEqual({ ok: true })
    expect((await turnOffAction()).ok).toBe(true)
  })
  it('refuses someone who is signed out', async () => {
    jar().clear()
    expect((await turnOnAction(phone('a'))).ok).toBe(false)
    expect(await devices()).toEqual([])
  })
  it('stops one person from adding devices without end', async () => {
    for (let i = 0; i < 20; i++) expect((await turnOnAction(phone('d' + i))).ok).toBe(true)
    expect((await turnOnAction(phone('one-more'))).ok).toBe(false)
  })
  it('a new address for the same browser replaces the old one', async () => {
    await turnOnAction(phone('old')); await turnOnAction(phone('new'))
    expect(await devices()).toEqual([[me.id, 'new']])
  })
  it('turning off removes this device', async () => {
    await turnOnAction(phone('a'))
    expect(await turnOffAction()).toEqual({ ok: true })
    expect(await devices()).toEqual([])
    expect(await deviceIsOn(me.id)).toBe(false)
  })
})

it('turning off still stops this device when the session has ended, and says so', async () => {
  await turnOnAction(phone('a'))
  jar().delete('clbg_student')
  expect(await turnOffAction()).toMatchObject({ ok: false, error: expect.stringMatching(/signed out/) })
  expect(await devices()).toEqual([])
})

/** Someone's phone: its own cookies. */
const onPhone = async (cookies: Map<string, string>, act: () => Promise<unknown>) => {
  const before = new Map(jar())
  jar().clear(); for (const [k, v] of cookies) jar().set(k, v)
  await act()
  cookies.clear(); for (const [k, v] of jar()) cookies.set(k, v)
  jar().clear(); for (const [k, v] of before) jar().set(k, v)
}

describe('the device follows who is signed in on it', () => {
  it("signing out removes this device and leaves the person's other device", async () => {
    const laptop = new Map<string, string>()
    await onPhone(laptop, async () => { await signInAs('student', me); await turnOnAction(phone('laptop')) })
    await turnOnAction(phone('phone'))
    await studentSignOutAction()
    expect(await devices()).toEqual([[me.id, 'laptop']])
  })
  it('someone else signing in where a session ran out stops the first person there', async () => {
    await turnOnAction(phone('shared'))
    jar().delete('clbg_student') // a session lasts 7 days
    const other = await person()
    expect((await studentSignInAction(other.email, 'password-1')).ok).toBe(true)
    expect(await devices()).toEqual([])
  })
  it('the same person signing in again keeps it on', async () => {
    await turnOnAction(phone('mine'))
    jar().delete('clbg_student')
    await studentSignInAction(me.email, 'password-1')
    expect(await devices()).toEqual([[me.id, 'mine']])
    expect(await deviceIsOn(me.id)).toBe(true)
  })
  it('turning on as someone else moves the device to them, dated from now', async () => {
    await turnOnAction(phone('shared'))
    await q('update push_subscriptions set created_at = $1', [inDays(-9)])
    jar().clear()
    const other = await person()
    await signInAs('student', other)
    await turnOnAction(phone('shared'))
    expect(await devices()).toEqual([[other.id, 'shared']])
    expect(Date.now() - (await q('select created_at from push_subscriptions'))[0].created_at).toBeLessThan(60000)
  })
  it('deleting the account removes all of its devices', async () => {
    await onPhone(new Map(), async () => { await signInAs('student', me); await turnOnAction(phone('b')) })
    await turnOnAction(phone('a'))
    expect(await devices()).toHaveLength(2)
    expect((await deleteAccountAction('password-1')).ok).toBe(true)
    expect(await devices()).toEqual([])
  })
  it('signing in and out still work when the devices table cannot be reached', async () => {
    await turnOnAction(phone('a'))
    await q('alter table push_subscriptions rename to gone')
    try {
      await studentSignOutAction()
      expect(jar().has('clbg_student')).toBe(false)
      jar().set('clbg_push', '11111111-2222-4333-8444-555555555555')
      expect((await studentSignInAction(me.email, 'password-1')).ok).toBe(true)
    } finally { await q('alter table gone rename to push_subscriptions') }
  })
})

it('running the schema again keeps devices', async () => {
  await turnOnAction(phone('a'))
  await runSchemaAgain()
  expect(await devices()).toEqual([[me.id, 'a']])
})
