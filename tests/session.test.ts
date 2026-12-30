import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it } from 'vitest'
import bcrypt from 'bcryptjs'
import * as siteActions from '@/app/actions'
import * as adminActions from '@/app/admin/(panel)/admins/actions'
import * as applicantActions from '@/app/admin/(panel)/applicants/actions'
import { GET as csv } from '@/app/admin/(panel)/applicants/export/route'
import { signUpAction, studentSignInAction } from '@/app/account/actions'
import { afterSignIn, currentStudent, isReady } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import { middleware } from '@/middleware'
import { jar, makeAdmin, makeStudent, q, resetDb, signInAs } from './support/helpers'

beforeEach(resetDb)
const ID = '11111111-2222-4333-8444-555555555555'
const quick = (pw: string) => bcrypt.hashSync(pw, 4)

describe('where people are sent after signing in', () => {
  it.each(['//evil.com', '/.//evil.com', '/a/..//evil.com', '/\\evil.com', '/\t/evil.com', 'https://evil.com', 'javascript:alert(1)', 'evil.com', '/admin', '/admin/applicants', '/x/../admin', '/ADMIN', '', null, undefined])(
    'does not follow %j', (n) => expect(safeNext(n)).toBe('/account'))
  it.each([`/o/${ID}`, `/o/${ID}/help`, '/opportunities?type=Grant&q=a%20b', '/', '/administration-guide'])('follows %s', (n) => expect(safeNext(n)).toBe(n))

  const row = { id: ID, name: 'Ada', email: 'a@test.local', whatsapp: null, password_hash: null, nile_student: true, level: '300', faculty: 'Law', department: 'Law' }
  it('asks the question first when it has not been answered, and remembers the listing', () => {
    const next = `/account/welcome?next=${encodeURIComponent(`/o/${ID}`)}`
    expect(afterSignIn({ ...row, kind: null, tracking_consent_at: null }, `/o/${ID}`)).toBe(next)
    expect(afterSignIn({ ...row, kind: 'startup', tracking_consent_at: null }, `/o/${ID}`)).toBe(next)
    expect(afterSignIn({ ...row, kind: null, tracking_consent_at: '2026-12-28' }, `/o/${ID}`)).toBe(next)
  })
  it('goes straight to the listing when it has', () => {
    expect(afterSignIn({ ...row, kind: 'startup', tracking_consent_at: '2026-12-28' }, `/o/${ID}`)).toBe(`/o/${ID}`)
  })
  it('asks an account that answered before level and faculty were asked, and never someone who is not a Nile student', () => {
    const old = { ...row, kind: 'startup' as const, tracking_consent_at: '2026-12-28', level: null, faculty: null, department: null }
    expect(afterSignIn({ ...old, nile_student: null }, `/o/${ID}`)).toBe(`/account/welcome?next=${encodeURIComponent(`/o/${ID}`)}`)
    expect(afterSignIn({ ...old, nile_student: false }, `/o/${ID}`)).toBe(`/o/${ID}`)
  })
  it('never carries an outside address through the question', () => {
    expect(afterSignIn({ ...row, kind: null, tracking_consent_at: null }, '//evil.com')).toBe('/account/welcome?next=%2Faccount')
  })
})

describe('the signed-in person', () => {
  it('comes with their type and consent', async () => {
    const s = await makeStudent({ kind: 'developer', tracking_consent_at: new Date().toISOString() })
    await signInAs('student', s)
    const me = await currentStudent()
    expect(me).toMatchObject({ id: s.id, kind: 'developer' })
    expect(isReady(me!)).toBe(true)
  })
  it('is nobody once the account is deleted, or with an admin session', async () => {
    const s = await makeStudent()
    await signInAs('student', s)
    await q('delete from students')
    expect(await currentStudent()).toBeNull()
    jar().clear()
    await signInAs('admin', await makeAdmin())
    expect(await currentStudent()).toBeNull()
  })
})

describe('many people on one connection', () => {
  const form = (i: number, over = {}) => ({ name: 'Ada', email: `new${i}@test.local`, whatsapp: '08031234567', password: 'password-1', consent: true, ...over })
  it('lets 60 people sign up in an hour, and stops the 61st', async () => {
    for (let i = 1; i <= 60; i++) expect(await signUpAction(form(i)), `sign-up ${i}`).toMatchObject({ ok: true })
    expect((await signUpAction(form(61))).error).toMatch(/Too many new accounts/)
  })
  it('does not count a sign-up that failed on a typo', async () => {
    for (let i = 0; i < 70; i++) expect((await signUpAction(form(1, { email: 'not-an-email' }))).error).toBe('Enter a valid email address.')
    expect(await signUpAction(form(1))).toMatchObject({ ok: true })
  })
  it('still lets an admin sign in after 20 failed student sign-ins', async () => {
    await makeAdmin({ email: 'exec@test.local', password_hash: quick('right-password') })
    for (let i = 0; i < 20; i++) {
      const s = await makeStudent({ password_hash: quick('theirs') })
      expect((await studentSignInAction(s.email, 'wrong')).error).toBe('Wrong email or password.')
    }
    expect(await siteActions.loginAction('exec@test.local', 'right-password')).toMatchObject({ ok: true })
  })
  it('still stops someone guessing one password', async () => {
    const s = await makeStudent({ password_hash: quick('theirs') })
    for (let i = 0; i < 5; i++) await studentSignInAction(s.email, 'wrong')
    expect((await studentSignInAction(s.email, 'theirs')).error).toMatch(/Too many failed attempts/)
  })
  it('still stops admin guesses across many emails after 20', async () => {
    for (let i = 0; i < 20; i++) await siteActions.loginAction((await makeAdmin({ password_hash: quick('x') })).email, 'wrong')
    await makeAdmin({ email: 'exec@test.local', password_hash: quick('right-password') })
    expect((await siteActions.loginAction('exec@test.local', 'right-password')).error).toMatch(/Too many failed attempts/)
  })
})

describe('a student session in the admin', () => {
  const visit = (path: string, cookie: string) => middleware(new NextRequest('https://site.test' + path, { headers: { cookie } }))
  it('is sent to the admin sign-in, even when copied into the admin cookie', async () => {
    const token = await signInAs('student', await makeStudent())
    for (const path of ['/admin', '/admin/applicants', '/admin/applicants/export', `/admin/opportunities/${ID}/edit`]) {
      for (const cookie of [`clbg_student=${token}`, `clbg_admin=${token}`]) {
        expect((await visit(path, cookie)).headers.get('location'), `${path} ${cookie.slice(0, 12)}`).toBe('https://site.test/admin/login')
      }
    }
    const admin = await signInAs('admin', await makeAdmin())
    expect((await visit('/admin', `clbg_admin=${admin}`)).headers.get('location')).toBeNull()
  })
  it('is not needed to set a password from a link, and that opens nothing else', async () => {
    expect((await visit('/admin/set-password/abc123', '')).headers.get('location')).toBeNull()
    for (const path of ['/admin/set-password', '/admin/set-password/', '/admin/set-password/a/b', '/admin/admins', '/admin/login/x']) expect((await visit(path, '')).headers.get('location'), path).toBe('https://site.test/admin/login')
  })

  // Every exported action is found by looping over the modules, so a new one is covered as soon as it is written
  const open = ['loginAction', 'logoutAction']
  const guarded = [...Object.entries(siteActions), ...Object.entries(applicantActions), ...Object.entries(adminActions)].filter(([n]) => !open.includes(n)) as [string, (...a: any[]) => Promise<unknown>][]
  it.each(guarded)('is refused by %s', async (_name, action) => {
    const token = await signInAs('student', await makeStudent())
    await expect(action()).rejects.toThrow('Not signed in as an admin')
    jar().set('clbg_admin', token)
    await expect(action()).rejects.toThrow('Not signed in as an admin')
  })
  it('cannot download the CSV', async () => {
    const token = await signInAs('student', await makeStudent())
    jar().set('clbg_admin', token)
    expect((await csv(new Request('https://site.test/admin/applicants/export'))).status).toBe(401)
  })
})
