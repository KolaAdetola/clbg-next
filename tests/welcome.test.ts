import { beforeEach, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import { resetPasswordAction, setKindAction, signUpAction, studentSignInAction, welcomeAction } from '@/app/account/actions'
import { createResetToken, getStudent } from '@/lib/applicants'
import { jar, makeStudent, q, resetDb, signInAs } from './support/helpers'

beforeEach(resetDb)
const HERE = '/o/11111111-2222-4333-8444-555555555555'
const ASK = `/account/welcome?next=${encodeURIComponent(HERE)}`
const form = { name: 'Ada Obi', email: 'ada@test.local', whatsapp: '0803 123 4567', password: 'password-1', consent: true }
const row = async () => (await q('select * from students'))[0]

describe('signing up from a listing', () => {
  it('asks startup or developer, then returns to the same listing', async () => {
    expect(await signUpAction({ ...form, next: HERE })).toEqual({ ok: true, next: ASK })
    expect(await welcomeAction({ kind: 'startup', consent: false, next: HERE })).toEqual({ ok: true, next: HERE })
    expect((await row()).kind).toBe('startup')
  })
  it('stores both consents', async () => {
    await signUpAction(form)
    const s = await row()
    expect([s.consent_at, s.tracking_consent_at]).toEqual([expect.any(Date), expect.any(Date)])
  })
  it('needs the consent box', async () => {
    expect((await signUpAction({ ...form, consent: false })).ok).toBe(false)
    expect(await row()).toBeUndefined()
  })
  it('never follows an outside address after the question', async () => {
    await signUpAction(form)
    expect((await welcomeAction({ kind: 'startup', consent: false, next: '//evil.com' })).next).toBe('/account')
  })
})

describe('an account from before the question', () => {
  it('is asked at sign-in, must agree once, and is not asked again', async () => {
    const s = await makeStudent({ password_hash: bcrypt.hashSync('password-1', 4) })
    expect((await studentSignInAction(s.email, 'password-1', HERE)).next).toBe(ASK)

    const refused = await welcomeAction({ kind: 'developer', consent: false, next: HERE })
    expect(refused.ok).toBe(false)
    expect(refused.error).toMatch(/Tick the box/)
    expect(await getStudent(s.id)).toMatchObject({ kind: null, tracking_consent_at: null })

    expect(await welcomeAction({ kind: 'developer', consent: true, next: HERE })).toEqual({ ok: true, next: HERE })
    expect((await studentSignInAction(s.email, 'password-1', HERE)).next).toBe(HERE)
  })
  it('keeps the date of the first agreement when the type is answered again', async () => {
    const s = await makeStudent({ kind: 'startup', tracking_consent_at: '2026-12-01T10:00:00Z' })
    await signInAs('student', s)
    await welcomeAction({ kind: 'developer', consent: true })
    expect(await row()).toMatchObject({ kind: 'developer', tracking_consent_at: new Date('2026-12-01T10:00:00Z') })
  })
})

it('someone an exec added by hand agrees to both when they first set a password', async () => {
  const s = await makeStudent({ consent_at: null, added_by_admin: true })
  const r = await resetPasswordAction(await createResetToken(s.id, null), 'password-1')
  expect(r.next).toBe('/account/welcome?next=%2Faccount')
  await welcomeAction({ kind: 'startup', consent: true })
  const after = await row()
  expect([after.consent_at, after.tracking_consent_at]).toEqual([expect.any(Date), expect.any(Date)])
})

describe('changing the type later', () => {
  it('works from the account and leaves consent alone', async () => {
    await signInAs('student', await makeStudent({ kind: 'startup' }))
    expect(await setKindAction('developer')).toEqual({ ok: true })
    expect(await row()).toMatchObject({ kind: 'developer', tracking_consent_at: null })
  })
  it.each(['both', '', 'admin', null])('refuses %j', async (kind) => {
    await signInAs('student', await makeStudent({ kind: 'startup', tracking_consent_at: new Date().toISOString() }))
    expect((await setKindAction(kind as any)).ok).toBe(false)
    expect((await welcomeAction({ kind: kind as any, consent: true })).ok).toBe(false)
    expect((await row()).kind).toBe('startup')
  })
  it('needs a signed-in student', async () => {
    jar().clear()
    await expect(setKindAction('startup')).rejects.toThrow('Not signed in')
    await expect(welcomeAction({ kind: 'startup', consent: true })).rejects.toThrow('Not signed in')
  })
})
