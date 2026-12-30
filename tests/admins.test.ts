import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import bcrypt from 'bcryptjs'
import { loginAction } from '@/app/actions'
import { updateApplicantAction } from '@/app/admin/(panel)/applicants/actions'
import { GET as csv } from '@/app/admin/(panel)/applicants/export/route'
import { addAdminAction, adminLinkAction, changePasswordAction, removeAdminAction } from '@/app/admin/(panel)/admins/actions'
import { setPasswordAction } from '@/app/admin/set-password/actions'
import { getAdminSession } from '@/lib/auth'
import { adminRows, linkOwner } from '@/lib/admins'
import { jar, makeAdmin, makeOpp, makeStudent, q, resetDb, signInAs } from './support/helpers'

// (panel) in a pattern would mean something else, so the folder is picked out by name
// @ts-expect-error Vite adds glob when the tests run
const found: Record<string, () => Promise<any>> = import.meta.glob('../src/app/admin/**/page.tsx')
const pages = Object.fromEntries(Object.entries(found).filter(([p]) => p.includes('/(panel)/')))
const ID = '11111111-2222-4333-8444-555555555555'
const quick = (pw: string) => bcrypt.hashSync(pw, 4)
const exec = (email: string, pw = 'first-password') => makeAdmin({ email, password_hash: quick(pw) })
const canSignIn = async (email: string, pw: string) => { const had = new Map(jar()); const r = await loginAction(email, pw); jar().clear(); for (const [k, v] of had) jar().set(k, v); return r.ok }
const tokenOf = (url?: string) => url!.split('/').pop()!
const refused = { ok: false, error: 'This link has expired or was already used. Ask another admin for a new one.' }

let me: any
beforeEach(async () => { await resetDb(); me = await exec('me@test.local'); await loginAction('me@test.local', 'first-password') })
afterEach(() => { vi.useRealTimers() })

describe('an admin who is removed', () => {
  const removed = async () => { await q('delete from admins where id = $1', [me.id]) }
  it('is signed out straight away', async () => {
    expect(await getAdminSession()).toMatchObject({ id: me.id, email: 'me@test.local' })
    await removed()
    expect(await getAdminSession()).toBeNull()
    await expect(updateApplicantAction(ID, {} as any, {} as any)).rejects.toThrow('Not signed in as an admin')
    expect((await csv(new Request('https://site.test/admin/applicants/export'))).status).toBe(401)
  })
  // Moving between admin pages does not load the frame around them again, so every page has to check for itself
  it.each(Object.keys(pages))('cannot open %s from a tab left open', async (path) => {
    const Page = (await pages[path]()).default
    const o = await makeOpp()
    await removed()
    const props = { params: Promise.resolve({ id: o.id }), searchParams: Promise.resolve({}) }
    await expect((async () => Page(props))()).rejects.toMatchObject({ digest: expect.stringContaining('/admin/login') })
  })
  it('finds every admin page', () => expect(Object.keys(pages).length).toBeGreaterThanOrEqual(10))
})

describe('sessions', () => {
  it('end on other devices when the password changes', async () => {
    await q('update admins set password_hash = $1 where id = $2', [quick('something-else'), me.id])
    expect(await getAdminSession()).toBeNull()
  })
  it('from before this check have to sign in once more', async () => {
    await signInAs('admin', me, { v: undefined })
    expect(await getAdminSession()).toBeNull()
  })
})

describe('adding an admin', () => {
  it('gives a link to set their password, which signs them in', async () => {
    const r = await addAdminAction('  New.Exec@Test.local ')
    expect(r).toMatchObject({ ok: true, email: 'new.exec@test.local' })
    expect(r.url).toMatch(/^https:\/\/site\.test\/admin\/set-password\/[0-9a-f]+$/)
    jar().clear()
    expect(await setPasswordAction(tokenOf(r.url), 'their-own-password')).toEqual({ ok: true })
    expect(await getAdminSession()).toMatchObject({ email: 'new.exec@test.local' })
    expect(await canSignIn('new.exec@test.local', 'their-own-password')).toBe(true)
  })
  it('lets nobody in before a password is set', async () => {
    await addAdminAction('new@test.local')
    const [{ password_hash }] = await q(`select password_hash from admins where email = 'new@test.local'`)
    for (const pw of ['', password_hash, 'first-password']) expect(await canSignIn('new@test.local', pw)).toBe(false)
  })
  it.each([['not-an-email', 'Enter a valid email address.'], ['', 'Enter a valid email address.'], ['ME@test.local', 'me@test.local is already an admin.']])('refuses %j', async (email, error) => {
    expect(await addAdminAction(email)).toEqual({ ok: false, error })
    expect(await q('select 1 from admins')).toHaveLength(1)
  })
  it('works for someone who also has a student account', async () => {
    const s = await makeStudent()
    expect(await addAdminAction(s.email)).toMatchObject({ ok: true })
  })
})

describe('the list', () => {
  it('says who has not set a password, and never holds a password', async () => {
    await addAdminAction('new@test.local')
    const rows = await adminRows()
    expect(rows.map((r) => [r.email, r.ready])).toEqual([['me@test.local', true], ['new@test.local', false]])
    expect(Object.keys(rows[0]).sort()).toEqual(['created_at', 'email', 'id', 'ready'])
  })
})

describe('a password link', () => {
  const link = async (id: string) => tokenOf((await adminLinkAction(id)).url)
  it('works once, and cancels the others', async () => {
    const a = await exec('ada@test.local'), one = await link(a.id), two = await link(a.id)
    expect(await linkOwner(one)).toMatchObject({ email: 'ada@test.local' })
    expect(await setPasswordAction(one, 'a-new-password')).toEqual({ ok: true })
    expect(await setPasswordAction(one, 'and-another-one')).toEqual(refused)
    expect(await setPasswordAction(two, 'and-another-one')).toEqual(refused)
    expect(await linkOwner(two)).toBeNull()
    expect([await canSignIn('ada@test.local', 'a-new-password'), await canSignIn('ada@test.local', 'first-password')]).toEqual([true, false])
  })
  it('lets only one of two people use it at the same moment', async () => {
    const t = await link((await exec('ada@test.local')).id)
    const r = await Promise.all([setPasswordAction(t, 'first-one-here'), setPasswordAction(t, 'second-one-here')])
    expect(r.filter((x) => x.ok)).toHaveLength(1)
  })
  it('stops after 24 hours', async () => {
    const t = await link((await exec('ada@test.local')).id), now = Date.now()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now + 23.9 * 36e5); expect(await linkOwner(t)).not.toBeNull()
    vi.setSystemTime(now + 24.1 * 36e5); expect(await linkOwner(t)).toBeNull()
    expect(await setPasswordAction(t, 'a-new-password')).toEqual(refused)
  })
  it('stops when the person is removed', async () => {
    const a = await exec('ada@test.local'), t = await link(a.id)
    await removeAdminAction(a.id)
    expect(await setPasswordAction(t, 'a-new-password')).toEqual(refused)
  })
  it('cannot be changed to another person or a later time', async () => {
    const a = await exec('ada@test.local'), t = await link(a.id)
    const mine = me.id.replace(/-/g, '')
    const later = (parseInt(t.slice(32, 40), 16) + 9999).toString(16).padStart(8, '0')
    for (const bad of [mine + t.slice(32), t.slice(0, 32) + later + t.slice(40), t.slice(0, -1) + (t.endsWith('0') ? '1' : '0'), t.slice(0, -2), t + '00', '', 'x', '../admin', 'é'.repeat(104)]) {
      expect(await linkOwner(bad), bad.slice(0, 20)).toBeNull()
      expect(await setPasswordAction(bad, 'a-new-password')).toEqual(refused)
    }
    expect(await linkOwner(t)).not.toBeNull()
  })
  it('is not used up by a password that is too short', async () => {
    const t = await link((await exec('ada@test.local')).id)
    expect(await setPasswordAction(t, 'too-short')).toEqual({ ok: false, error: 'Use a password of at least 10 characters.' })
    expect(await setPasswordAction(t, 'long-enough-now')).toEqual({ ok: true })
  })
  it('is not made for someone who is gone', async () => {
    for (const id of [ID, 'nonsense', '']) expect(await adminLinkAction(id)).toEqual({ ok: false, error: 'This person is no longer an admin.' })
  })
})

describe('removing an admin', () => {
  it('takes them off the list and leaves their people with nobody', async () => {
    const a = await exec('ada@test.local'), s = await makeStudent(), o = await makeOpp()
    await q('insert into help_requests (student_id, opportunity_id, assigned_admin_id) values ($1,$2,$3)', [s.id, o.id, a.id])
    expect(await removeAdminAction(a.id)).toEqual({ ok: true })
    expect((await adminRows()).map((r) => r.email)).toEqual(['me@test.local'])
    expect(await q('select assigned_admin_id from help_requests')).toEqual([{ assigned_admin_id: null }])
  })
  it('never removes yourself, so there is always an admin left', async () => {
    expect(await removeAdminAction(me.id)).toEqual({ ok: false, error: 'You cannot remove yourself. Ask another admin.' })
    expect(await removeAdminAction(me.id.toUpperCase())).toMatchObject({ ok: false })
    expect(await adminRows()).toHaveLength(1)
  })
  it('says so when they are already gone', async () => {
    for (const id of [ID, 'nonsense', '']) expect(await removeAdminAction(id)).toEqual({ ok: false, error: 'This person is no longer an admin.' })
  })
})

describe('changing your own password', () => {
  it('needs the current one, keeps you signed in here and signs you out elsewhere', async () => {
    const elsewhere = jar().get('clbg_admin')!
    expect(await changePasswordAction('wrong-password', 'my-new-password')).toEqual({ ok: false, error: 'That is not your current password.' })
    expect(await changePasswordAction('first-password', 'short')).toEqual({ ok: false, error: 'Use a password of at least 10 characters.' })
    expect(await changePasswordAction('first-password', 'my-new-password')).toEqual({ ok: true })
    expect(await getAdminSession()).toMatchObject({ id: me.id })
    jar().set('clbg_admin', elsewhere)
    expect(await getAdminSession()).toBeNull()
    expect([await canSignIn('me@test.local', 'my-new-password'), await canSignIn('me@test.local', 'first-password')]).toEqual([true, false])
  })
  it('stops someone guessing it at an open computer', async () => {
    for (let i = 0; i < 5; i++) await changePasswordAction('wrong-password', 'my-new-password')
    expect((await changePasswordAction('first-password', 'my-new-password')).error).toMatch(/Too many failed attempts/)
  })
})
