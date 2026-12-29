import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { GET } from '@/app/api/daily/route'
import { failPush, inDays, makeDevice, makeOpp, makeStudent, q, resetDb, sent } from './support/helpers'

const HOUR = 1 / 24, SECRET = 'daily-secret-daily-secret'
let me: any
beforeEach(async () => {
  await resetDb()
  vi.stubEnv('CRON_SECRET', SECRET)
  me = await makeStudent({ kind: 'startup', tracking_consent_at: inDays(-20) })
  await makeDevice(me, 'phone')
})
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks() })

const opened = async (hoursAgo: number, over = {}) => {
  const o = await makeOpp({ published_at: inDays(-30), ...over })
  await q('insert into apply_clicks (student_id, opportunity_id, clicked_at) values ($1, $2, $3)', [me.id, o.id, inDays(-hoursAgo * HOUR)])
}
const run = async (authorization: string | null = `Bearer ${SECRET}`) => {
  const r = await GET(new Request('https://site.test/api/daily', { headers: authorization === null ? {} : { authorization } }))
  return { status: r.status, body: await r.json() }
}
const none = { people: 0, sent: 0, failed: 0, removed: 0 }
const claimed = async () => (await q('select count(*)::int as n from notifications where pushed_at is not null'))[0].n

describe('who may run it', () => {
  it.each([[null], [''], ['Bearer '], ['Bearer wrong'], [SECRET], [`Bearer ${SECRET}x`], [`bearer ${SECRET}`]])('refuses the header %j', async (header) => {
    await opened(80)
    expect((await run(header)).status).toBe(401)
    expect(sent()).toEqual([]); expect(await claimed()).toBe(0)
  })
  it.each(['', undefined])('refuses everyone while CRON_SECRET is %j', async (value) => {
    vi.stubEnv('CRON_SECRET', value as any)
    await opened(80)
    for (const h of [null, 'Bearer ', 'Bearer undefined', `Bearer ${SECRET}`]) expect((await run(h)).status).toBe(401)
    expect(await claimed()).toBe(0)
  })
})

describe('the daily job', () => {
  it('asks "How did it go?" 3 days after the application was opened', async () => {
    await opened(71, { title: 'Early' }); await opened(73, { title: 'Due' })
    expect(await run()).toEqual({ status: 200, body: { people: 1, sent: 1, failed: 0, removed: 0 } })
    expect(sent()[0]).toMatchObject({ title: 'How did it go?', body: expect.stringMatching(/^You opened Due on /), url: '/account/notifications' })
  })
  it('reminds about a deadline within 2 days', async () => {
    await opened(1, { title: 'Later', deadline: inDays(49 * HOUR) }); await opened(1, { title: 'Soon', deadline: inDays(47 * HOUR) })
    await run()
    expect(sent().map((m) => m.title)).toEqual([expect.stringMatching(/^Soon closes (tomorrow|on )/)])
  })
  it('sends nothing twice when it runs twice, or twice at once', async () => {
    await opened(73); await opened(1, { deadline: inDays(1) })
    const both = await Promise.all([run(), run()])
    expect(both.map((r) => r.body.sent).sort()).toEqual([0, 1])
    expect((await run()).body).toEqual(none)
    expect(sent()).toHaveLength(1)
  })
  it('sends one message when several things are due', async () => {
    await opened(73); await opened(1, { deadline: inDays(1) })
    await run()
    expect(sent().map((m) => m.title)).toEqual(['2 applications need a look'])
  })
  it('leaves new opportunities to publishing', async () => {
    await makeOpp({ published_at: inDays(-1) })
    expect((await run()).body).toEqual(none)
  })
  it('does not try again after a failed send', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await opened(73)
    failPush(500)
    expect((await run()).body).toMatchObject({ sent: 0, failed: 1 })
    expect((await run()).body).toEqual(none)
  })
  it('does nothing, and keeps everything for later, while the keys are not set', async () => {
    vi.stubEnv('VAPID_PUBLIC_KEY', '')
    await opened(73)
    expect(await run()).toEqual({ status: 200, body: none })
    expect(await claimed()).toBe(0)
  })
  it('answers with an error Vercel will show when the database cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await q('alter table push_subscriptions rename to gone')
    try { expect((await run()).status).toBe(500) } finally { await q('alter table gone rename to push_subscriptions') }
  })
})

it('is scheduled once a day, at 9 in the morning in Lagos', () => {
  expect(JSON.parse(readFileSync('vercel.json', 'utf8')).crons).toEqual([{ path: '/api/daily', schedule: '0 8 * * *' }])
})
