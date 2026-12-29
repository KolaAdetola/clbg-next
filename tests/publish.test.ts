import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importAction, publishDraftsAction, saveOpportunityAction, setStatusAction } from '@/app/actions'
import { listOpportunities } from '@/lib/db'
import { listNotifications, syncNotifications } from '@/lib/notifications'
import { afterResponse, failPush, inDays, jar, makeAdmin, makeDevice, makeOpp, makeStudent, q, resetDb, sent, signInAs } from './support/helpers'

let ada: any, dev: any
beforeEach(async () => {
  await resetDb()
  ada = await makeStudent({ kind: 'startup', tracking_consent_at: inDays(-20) }); await makeDevice(ada, 'ada')
  dev = await makeStudent({ kind: 'developer', tracking_consent_at: inDays(-20) }); await makeDevice(dev, 'dev')
  await signInAs('admin', await makeAdmin())
})
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks() })

const draft = (over = {}) => makeOpp({ status: 'draft', published_at: null, ...over })
/** Who has been messaged since the last look, and the title they saw. */
const news = async () => { await afterResponse(); return sent().splice(0).map((m) => `${m.endpoint.split('/').pop()}: ${m.title}`).sort() }
const form = (over = {}) => ({ title: 'Grant', deadline: inDays(9), external_url: 'https://forms.gle/a', status: 'published' as const, ...over })
const status = async (id: string) => (await q('select status from opportunities where id = $1', [id]))[0].status

describe('publishing sends once, only to the matching type', () => {
  it('from the menu', async () => {
    const o = await draft({ title: 'For startups', audience: 'startup' })
    await setStatusAction(o.id, 'published')
    expect(await news()).toEqual(['ada: For startups'])
    const d = await draft({ title: 'For developers', audience: 'developer' })
    await setStatusAction(d.id, 'published')
    expect(await news()).toEqual(['dev: For developers'])
    const b = await draft({ title: 'For both', audience: 'both' })
    await setStatusAction(b.id, 'published')
    expect(await news()).toEqual(['ada: For both', 'dev: For both'])
  })
  it('from the edit form', async () => {
    const o = await draft({ audience: 'startup' })
    expect(await saveOpportunityAction(form({ id: o.id, title: 'Edited', audience: 'startup' }))).toEqual({ ok: true })
    expect(await news()).toEqual(['ada: Edited'])
  })
  it('as a new listing saved as Open', async () => {
    expect(await saveOpportunityAction(form({ title: 'Straight away', audience: 'developer' }))).toEqual({ ok: true })
    expect(await news()).toEqual(['dev: Straight away'])
  })
  it('once, when Publish is tapped twice', async () => {
    const o = await draft()
    await Promise.all([setStatusAction(o.id, 'published'), setStatusAction(o.id, 'published')])
    expect(await news()).toHaveLength(2) // ada and dev, one each
  })
  it('nothing when saved as a draft, or published after its deadline', async () => {
    await saveOpportunityAction(form({ status: 'draft' as any }))
    const o = await draft({ deadline: inDays(-1) })
    await setStatusAction(o.id, 'published')
    expect(await news()).toEqual([])
  })
})

describe('editing or publishing again sends nothing', () => {
  it('after an edit, closing and reopening, or going back to draft', async () => {
    const o = await draft()
    await setStatusAction(o.id, 'published'); await news()
    await saveOpportunityAction(form({ id: o.id, title: 'Better title' }))
    await setStatusAction(o.id, 'closed'); await setStatusAction(o.id, 'published')
    await setStatusAction(o.id, 'draft'); await setStatusAction(o.id, 'published')
    await setStatusAction(o.id, 'draft'); await publishDraftsAction([o.id])
    expect(await news()).toEqual([])
    expect(await status(o.id)).toBe('published')
  })
  it('for a listing that was open before phones were a thing', async () => {
    const o = await makeOpp({ published_at: inDays(-3) })
    await saveOpportunityAction(form({ id: o.id }))
    expect(await news()).toEqual([])
  })
  it('changing who it is for puts it in the bell of the other type, without a message', async () => {
    const o = await draft({ audience: 'startup' })
    await setStatusAction(o.id, 'published'); await news()
    await saveOpportunityAction(form({ id: o.id, title: 'Now for both', audience: 'both' }))
    expect(await news()).toEqual([])
    await syncNotifications(dev.id)
    expect((await listNotifications(dev.id)).map((n) => n.title)).toEqual(['Now for both'])
  })
})

describe('publishing several drafts', () => {
  const four = async () => [await draft({ title: 'S1', audience: 'startup' }), await draft({ title: 'S2', audience: 'startup' }), await draft({ title: 'D1', audience: 'developer' }), await draft({ title: 'Both', audience: 'both' })].map((o) => o.id)

  it('sends each person one message, about the ones that fit them', async () => {
    expect(await publishDraftsAction(await four())).toEqual({ ok: true, n: 4 })
    expect(await news()).toEqual(['ada: 3 new opportunities for startups', 'dev: 2 new opportunities for developers'])
    expect((await listOpportunities()).length).toBe(4)
  })
  it('leaves out listings that were published before', async () => {
    const ids = [await draft({ title: 'Brand new', audience: 'startup' }), await draft({ title: 'Back again', audience: 'startup', published_at: inDays(-2) })].map((o) => o.id)
    expect(await publishDraftsAction(ids)).toEqual({ ok: true, n: 2 })
    expect(await news()).toEqual(['ada: Brand new'])
  })
  it('skips drafts whose deadline has passed, and listings that are not drafts', async () => {
    const past = await draft({ deadline: inDays(-1) }), closed = await makeOpp({ status: 'closed' }), ok = await draft()
    expect(await publishDraftsAction([past.id, closed.id, ok.id, 'nonsense'])).toEqual({ ok: true, n: 1 })
    expect([await status(past.id), await status(closed.id), await status(ok.id)]).toEqual(['draft', 'closed', 'published'])
  })
  it('says so when there is nothing to publish', async () => {
    for (const ids of [[], ['nonsense'], null as any]) expect((await publishDraftsAction(ids)).ok).toBe(false)
  })
  it('refuses a student and a signed-out visitor', async () => {
    const o = await draft()
    jar().clear()
    await expect(publishDraftsAction([o.id])).rejects.toThrow('Not signed in')
    await signInAs('student', ada)
    await expect(publishDraftsAction([o.id])).rejects.toThrow('Not signed in')
    expect(await status(o.id)).toBe('draft')
  })
  it('importing saves drafts and sends nothing', async () => {
    expect(await importAction([form({ title: 'A' }), form({ title: 'B' })])).toEqual({ ok: true, n: 2 })
    expect(await news()).toEqual([])
  })
})

describe('a problem with sending never blocks publishing', () => {
  beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}) })
  it('when the push service is down', async () => {
    failPush(500)
    const o = await draft()
    await setStatusAction(o.id, 'published')
    await expect(afterResponse()).resolves.toBeUndefined()
    expect(await status(o.id)).toBe('published')
  })
  it('when the notification tables cannot be reached', async () => {
    await q('alter table push_subscriptions rename to gone')
    try {
      expect(await saveOpportunityAction(form())).toEqual({ ok: true })
      await expect(afterResponse()).resolves.toBeUndefined()
      expect(await listOpportunities()).toHaveLength(1)
    } finally { await q('alter table gone rename to push_subscriptions') }
  })
  it('when the keys are not set: nothing is sent, and nothing is marked as sent', async () => {
    vi.stubEnv('VAPID_PRIVATE_KEY', '')
    const o = await draft()
    await setStatusAction(o.id, 'published')
    expect(await news()).toEqual([])
    expect(await status(o.id)).toBe('published')
    expect((await q('select count(*)::int as n from notifications where pushed_at is not null'))[0].n).toBe(0)
  })
})
