import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/o/[id]/apply/route'
import { publicList } from '@/lib/board'
import { clickFor, recordClick } from '@/lib/clicks'
import { NOT_ASKED, inDays, jar, makeAdmin, makeOpp, makeStudent, q, resetDb, signInAs } from './support/helpers'

beforeEach(resetDb)
const now = new Date().toISOString()
const ready = (over = {}) => makeStudent({ kind: 'startup', tracking_consent_at: now, ...over })
const clicks = () => q('select * from apply_clicks')
const tap = async (id: string, url = `https://site.test/o/${id}/apply`, init: RequestInit = {}) => {
  const r = await POST(new Request(url, { method: 'POST', ...init }), { params: Promise.resolve({ id }) })
  return [r.status, r.headers.get('location')]
}

describe('tapping Apply', () => {
  it('records who, what and when, then opens the saved link', async () => {
    const s = await ready(), o = await makeOpp({ external_url: 'https://forms.gle/open1' })
    await signInAs('student', s)
    expect(await tap(o.id)).toEqual([303, 'https://forms.gle/open1'])
    const [c, ...more] = await clicks()
    expect(more).toEqual([])
    expect(c).toMatchObject({ student_id: s.id, opportunity_id: o.id, answer: null })
    expect(Date.now() - c.clicked_at.getTime()).toBeLessThan(60000)
    expect(await clickFor(s.id, o.id)).toMatchObject({ clicked_at: c.clicked_at.toISOString(), answer: null })
  })
  it('does not tell the organiser where the person came from', async () => {
    await signInAs('student', await ready())
    const o = await makeOpp()
    const r = await POST(new Request('https://site.test/x', { method: 'POST' }), { params: Promise.resolve({ id: o.id }) })
    expect(r.headers.get('referrer-policy')).toBe('no-referrer')
  })
  it('keeps one record and the first date when tapped again', async () => {
    await signInAs('student', await ready())
    const o = await makeOpp()
    await tap(o.id)
    await q(`update apply_clicks set clicked_at = '2026-12-20T10:00:00Z'`)
    expect(await tap(o.id)).toEqual([303, 'https://forms.gle/open1'])
    const all = await clicks()
    expect(all.map((c) => c.clicked_at.toISOString())).toEqual(['2026-12-20T10:00:00.000Z'])
  })
  it('keeps one record when tapped twice at the same moment', async () => {
    await signInAs('student', await ready())
    const o = await makeOpp()
    expect(await Promise.all([tap(o.id), tap(o.id)])).toEqual([[303, 'https://forms.gle/open1'], [303, 'https://forms.gle/open1']])
    expect(await clicks()).toHaveLength(1)
  })
  it('goes to the listing when the database cannot be reached', async () => {
    await signInAs('student', await ready())
    const o = await makeOpp()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'))
    try { expect(await tap(o.id)).toEqual([303, `/o/${o.id}`]) } finally { vi.restoreAllMocks() }
    expect(await clicks()).toEqual([])
  })
  it('opens a saved link that has letters outside plain English', async () => {
    await signInAs('student', await ready())
    const o = await makeOpp({ external_url: 'https://example.org/bourse-été/日本' })
    expect(await tap(o.id)).toEqual([303, 'https://example.org/bourse-%C3%A9t%C3%A9/%E6%97%A5%E6%9C%AC'])
  })
})

const shut: [string, Record<string, unknown>][] = [
  ['closed', { status: 'closed' }], ['draft', { status: 'draft' }], ['past its deadline', { deadline: inDays(-1) }],
  ['without a link', { external_url: null }], ['with a link that is not a web address', { external_url: 'javascript:alert(1)' }],
]
describe('a listing nobody can apply to', () => {
  it.each(shut)('%s: back to the listing, no record', async (_n, over) => {
    await signInAs('student', await ready())
    const o = await makeOpp(over)
    expect(await tap(o.id)).toEqual([303, `/o/${o.id}`])
    expect(await clicks()).toEqual([])
  })
  it.each(shut.slice(0, 3))('%s: refused by the record itself too', async (_n, over) => {
    const s = await ready(), o = await makeOpp(over)
    await recordClick(s.id, o.id)
    expect(await clicks()).toEqual([])
  })
  it('that does not exist: no record and no error', async () => {
    await signInAs('student', await ready())
    expect(await tap('not-a-listing')).toEqual([303, '/o/not-a-listing'])
    expect(await tap('11111111-2222-4333-8444-555555555555')).toEqual([303, '/o/11111111-2222-4333-8444-555555555555'])
  })
})

describe('someone who cannot be recorded yet', () => {
  it('signed out: goes to sign up and comes back to the listing', async () => {
    const o = await makeOpp()
    expect(await tap(o.id)).toEqual([303, `/account/sign-up?next=%2Fo%2F${o.id}`])
    expect(await clicks()).toEqual([])
  })
  it('signed in as an admin only: same as signed out', async () => {
    await signInAs('admin', await makeAdmin())
    const o = await makeOpp()
    expect(await tap(o.id)).toEqual([303, `/account/sign-up?next=%2Fo%2F${o.id}`])
  })
  it('account deleted on another phone: same as signed out, no error', async () => {
    const s = await ready(), o = await makeOpp()
    await signInAs('student', s)
    await q('delete from students')
    expect(await tap(o.id)).toEqual([303, `/account/sign-up?next=%2Fo%2F${o.id}`])
    await expect(recordClick(s.id, o.id)).resolves.toBeUndefined()
    expect(await clicks()).toEqual([])
  })
  it('has not answered the question: asked first, then back to the listing', async () => {
    await signInAs('student', await makeStudent())
    const o = await makeOpp()
    expect(await tap(o.id)).toEqual([303, `/account/welcome?next=%2Fo%2F${o.id}`])
    expect(await clicks()).toEqual([])
  })
  it('asks an account from before level and faculty were asked, and records nothing yet', async () => {
    await signInAs('student', await ready(NOT_ASKED))
    const o = await makeOpp()
    expect(await tap(o.id)).toEqual([303, `/account/welcome?next=%2Fo%2F${o.id}`])
    expect(await clicks()).toEqual([])
  })
})

it('ignores any address in the request', async () => {
  await signInAs('student', await ready())
  const o = await makeOpp()
  const body = new URLSearchParams({ next: 'https://evil.com', url: 'https://evil.com', to: '//evil.com' })
  expect(await tap(o.id, `https://site.test/o/${o.id}/apply?next=https://evil.com&url=https://evil.com`, { body })).toEqual([303, 'https://forms.gle/open1'])
  jar().clear()
  expect(await tap(o.id, `https://site.test/o/${o.id}/apply?next=https://evil.com`, { body })).toEqual([303, `/account/sign-up?next=%2Fo%2F${o.id}`])
})

it('opening the address directly goes to the listing and records nothing', async () => {
  await signInAs('student', await ready())
  const o = await makeOpp()
  const r = await GET(new Request(`https://site.test/o/${o.id}/apply?next=https://evil.com`), { params: Promise.resolve({ id: o.id }) })
  expect([r.status, r.headers.get('location')]).toEqual([303, `/o/${o.id}`])
  expect(await clicks()).toEqual([])
})

it('the public list never carries the outside link', async () => {
  await makeOpp({ external_url: 'https://forms.gle/secret' })
  const list = await publicList()
  expect(list).toHaveLength(1)
  expect(JSON.stringify(list)).not.toContain('forms.gle')
})

describe('demo mode', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.resetModules() })
  it('goes straight to the organiser without an account', async () => {
    vi.resetModules()
    vi.stubEnv('DATABASE_URL', '')
    vi.spyOn(process, 'cwd').mockReturnValue(mkdtempSync(join(tmpdir(), 'clbg-demo-')))
    const demo = await import('@/app/o/[id]/apply/route')
    const r = await demo.POST(new Request('https://site.test/o/demo-1/apply', { method: 'POST' }), { params: Promise.resolve({ id: 'demo-1' }) })
    expect([r.status, r.headers.get('location')]).toEqual([303, 'https://forms.gle/example1'])
  })
})
