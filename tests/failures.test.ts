import { beforeEach, describe, expect, it } from 'vitest'
import * as account from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import { inDays, makeOpp, makeStudent, q, resetDb, signInAs } from './support/helpers'

beforeEach(resetDb)

describe('a form that cannot reach the site', () => {
  it('gets a message instead of an error', async () => {
    expect(await attempt(async () => { throw new TypeError('Failed to fetch') })).toEqual({ ok: false, error: expect.stringMatching(/did not go through.*connection.*try again/i) })
  })
  it('passes the real answer through untouched', async () => {
    expect(await attempt(async () => ({ ok: true, next: '/account' }))).toEqual({ ok: true, next: '/account' })
    expect(await attempt(async () => ({ ok: false, error: 'Enter your name.' }))).toEqual({ ok: false, error: 'Enter your name.' })
  })
})

describe('when the session has ended', () => {
  // These work signed out. Every other student action is found by looping, so a new one is covered as soon as it is written.
  const open = ['signUpAction', 'studentSignInAction', 'studentSignOutAction', 'resetPasswordAction', 'markReadAction']
  const actions = Object.entries(account).filter(([n]) => !open.includes(n)) as [string, (...a: any[]) => Promise<unknown>][]
  const said = { ok: false, error: expect.stringMatching(/signed out.*reload/i) }
  it.each(actions)('%s says so', async (_name, action) => {
    expect(await action('x', {})).toEqual(said)
  })
  it('also when the account was deleted on another phone, and nothing is saved', async () => {
    const s = await makeStudent({ kind: 'startup', tracking_consent_at: inDays(-9) }), o = await makeOpp()
    await signInAs('student', s)
    await q('delete from students')
    expect(await account.answerAction(o.id, 'submitted')).toEqual(said)
  })
  it('opening the bell signed out does nothing', async () => expect(await account.markReadAction()).toBeUndefined())
})
