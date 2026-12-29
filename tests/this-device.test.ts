import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { studentSignInAction, turnOnAction } from '@/app/account/actions'
import { dropAddress, isIphoneApp, signOutHere, turnOnHere } from '@/lib/this-device'
import bcrypt from 'bcryptjs'
import { inDays, jar, makeStudent, phone, q, resetDb, signInAs } from './support/helpers'

const KEY = 'B' + 'A'.repeat(86)
/** A browser holding (or able to make) one address for messages. */
function browser(name: string, has = true) {
  const b = { has, dropped: 0 }
  const sub = { unsubscribe: async () => { b.has = false; b.dropped++; return true }, toJSON: () => phone(name) }
  const reg = { pushManager: { getSubscription: async () => (b.has ? sub : null), subscribe: async () => { b.has = true; return sub } } }
  vi.stubGlobal('navigator', { userAgent: 'test', serviceWorker: { register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg } })
  return b
}
const rows = () => q('select student_id from push_subscriptions')
let me: any
beforeEach(async () => { await resetDb(); me = await makeStudent({ kind: 'startup', tracking_consent_at: inDays(-20), password_hash: bcrypt.hashSync('password-1', 4) }); await signInAs('student', me) })
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('signing out', () => {
  it('stops this device on the site and in the browser', async () => {
    const b = browser('a', false)
    expect(await turnOnHere(KEY)).toEqual({ ok: true })
    expect([b.has, (await rows()).length]).toEqual([true, 1])
    await signOutHere()
    expect([b.has, (await rows()).length, jar().has('clbg_student')]).toEqual([false, 0, false])
  })
  it('stops the browser even when the devices table cannot be reached', async () => {
    const b = browser('a', false)
    await turnOnHere(KEY)
    await q('alter table push_subscriptions rename to gone')
    try { await signOutHere() } finally { await q('alter table gone rename to push_subscriptions') }
    expect([b.has, jar().has('clbg_student')]).toEqual([false, false])
  })
})

describe('turning on, when the answer from the site is lost', () => {
  it('leaves the browser without an address, so the next person here gets nothing', async () => {
    const b = browser('shared', false), set = jar().set
    jar().set = () => { jar().set = set; throw new Error('connection lost') } // the row is saved, the cookie never arrives
    const r = await turnOnHere(KEY)
    expect(r.ok).toBe(false)
    expect(await rows()).toHaveLength(1)
    expect(b.has).toBe(false)
  })
})

describe('giving up the address', () => {
  it.each<[string, any]>([
    ['no service workers', {}],
    ['a browser that refuses', { serviceWorker: { getRegistration: async () => { throw new Error('refused') } } }],
    ['never turned on', { serviceWorker: { getRegistration: async () => undefined } }],
  ])('is quiet with %s', async (_, nav) => { vi.stubGlobal('navigator', nav); await expect(dropAddress()).resolves.toBeUndefined() })
  it('does not hold up signing out when the browser never answers', async () => {
    vi.useFakeTimers(); vi.stubGlobal('navigator', { serviceWorker: { getRegistration: () => new Promise(() => {}) } })
    let done = false; dropAddress().then(() => { done = true })
    await vi.advanceTimersByTimeAsync(3000)
    expect(done).toBe(true)
  })
})

it('cannot be turned on before saying startup or developer, because new listings would never arrive', async () => {
  const old = await makeStudent()
  await signInAs('student', old)
  const r = await turnOnAction(phone('a'))
  expect(r.ok).toBe(false)
  expect(r.error).toMatch(/startup or a developer/)
  expect(await rows()).toHaveLength(0)
})

describe('the iPhone home screen app, where Apply opens in place', () => {
  const on = (nav: any, standalone: boolean) => { vi.stubGlobal('navigator', nav); vi.stubGlobal('window', { matchMedia: () => ({ matches: standalone }) }); return isIphoneApp() }
  it.each<[string, any, boolean, boolean]>([
    ['iPhone app', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)' }, true, true],
    ['iPad app', { userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5 }, true, true],
    ['iPhone in Safari', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)' }, false, false],
    ['Android app', { userAgent: 'Mozilla/5.0 (Linux; Android 15)' }, true, false],
    ['a Mac', { userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 0 }, true, false],
  ])('%s', (_, nav, standalone, yes) => { expect(on(nav, standalone)).toBe(yes) })
})
