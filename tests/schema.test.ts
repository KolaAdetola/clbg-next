import { beforeEach, describe, expect, it } from 'vitest'
import { getOpportunity, listOpportunities, saveOpportunity, setStatus } from '@/lib/db'
import { inDays, makeOpp, q, resetDb, runSchemaAgain } from './support/helpers'

beforeEach(resetDb)

describe('the test database', () => {
  it('refuses a real Neon host', async () => {
    await expect(fetch('https://api.x.neon.tech/sql')).rejects.toThrow('Blocked')
  })
})

describe('running the schema again on a database with data', () => {
  it('keeps every row and dates old listings from when they were added', async () => {
    const pub = await makeOpp({ status: 'published', created_at: '2026-11-01T10:00:00Z' })
    const closed = await makeOpp({ status: 'closed', created_at: '2026-10-01T10:00:00Z' })
    const draft = await makeOpp({ status: 'draft', created_at: '2026-11-02T10:00:00Z' })
    await runSchemaAgain()
    expect(await getOpportunity(pub.id)).toMatchObject({ published_at: '2026-11-01T10:00:00.000Z', audience: 'both' })
    expect((await getOpportunity(closed.id))!.published_at).toBe('2026-10-01T10:00:00.000Z')
    expect((await getOpportunity(draft.id))!.published_at).toBeNull()
  })
  it('does not change a publish date that is already set', async () => {
    const o = await makeOpp({ created_at: '2026-11-01T10:00:00Z', published_at: '2026-12-01T10:00:00Z' })
    await runSchemaAgain()
    expect((await getOpportunity(o.id))!.published_at).toBe('2026-12-01T10:00:00.000Z')
  })
})

describe('the publish date', () => {
  const only = async () => (await listOpportunities(true))[0]
  const backdate = () => q(`update opportunities set published_at = '2026-12-01T10:00:00Z' where published_at is not null`)

  it('is empty for a draft and set when it is published', async () => {
    await saveOpportunity({ title: 'A', deadline: inDays(5), status: 'draft' })
    expect((await only()).published_at).toBeNull()
    await setStatus((await only()).id, 'published')
    expect(Date.now() - Date.parse((await only()).published_at!)).toBeLessThan(60000)
  })
  it('is set when a listing is saved as published straight away', async () => {
    await saveOpportunity({ title: 'A', deadline: inDays(5), status: 'published' })
    expect((await only()).published_at).toMatch(/^20\d\d-/)
  })
  it('is set when a draft is published from the edit form', async () => {
    await saveOpportunity({ title: 'A', deadline: inDays(5), status: 'draft' })
    await saveOpportunity({ id: (await only()).id, title: 'A', deadline: inDays(5), status: 'published' })
    expect((await only()).published_at).toMatch(/^20\d\d-/)
  })
  it('stays the same when the listing is edited, or closed and opened again', async () => {
    await saveOpportunity({ title: 'A', deadline: inDays(5), status: 'published' })
    await backdate()
    const { id } = await only()
    await saveOpportunity({ id, title: 'A better title', deadline: inDays(9), status: 'published' })
    await setStatus(id, 'closed')
    await setStatus(id, 'published')
    expect(await only()).toMatchObject({ title: 'A better title', published_at: '2026-12-01T10:00:00.000Z' })
  })
})

it('saves who a listing is for', async () => {
  await saveOpportunity({ title: 'A', deadline: inDays(5), audience: 'startup' })
  const [o] = await listOpportunities(true)
  expect(o.audience).toBe('startup')
  await saveOpportunity({ id: o.id, title: 'A', deadline: inDays(5), audience: 'developer' })
  expect((await getOpportunity(o.id))!.audience).toBe('developer')
})
