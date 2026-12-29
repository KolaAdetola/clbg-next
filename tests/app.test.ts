import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import vm from 'node:vm'
import sharp from 'sharp'
import { beforeEach, describe, expect, it } from 'vitest'
import manifest from '@/app/manifest'
import { messageFor } from '@/lib/push-text'

const size = (file: string) => { const b = readFileSync(file); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` }

describe('the app on the home screen', () => {
  const m = manifest()
  it('opens full screen at the dashboard', () => {
    expect(m).toMatchObject({ name: 'Collective Labs Opportunities', short_name: 'Collective Labs', id: '/', scope: '/', start_url: '/account', display: 'standalone' })
  })
  it('has the icons phones ask for, at the sizes it promises', () => {
    expect(m.icons!.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable'])
    for (const i of m.icons!) expect(size('public' + i.src)).toBe(i.sizes)
    expect(size('src/app/apple-icon.png')).toBe('180x180')
  })
  it('has a status bar mark that is the shape of the logo, not a box', async () => {
    // Android paints everything that is not see-through in one colour
    const alpha = await sharp('public/icons/badge-96.png').extractChannel(3).raw().toBuffer()
    const edge = [...alpha].filter((_, i) => i < 96 || i >= 96 * 95 || i % 96 === 0 || i % 96 === 95)
    expect(Math.max(...edge)).toBe(0)
    expect(Math.max(...alpha)).toBe(255)
  })
})

/** Runs public/sw.js the way a browser does, with everything it could touch recorded. */
function worker() {
  const on: Record<string, (e: any) => void> = {}, shown: any[] = [], opened: string[] = [], windows: any[] = []
  const forbidden = (what: string) => new Proxy({}, { get: () => { throw new Error(`The service worker used ${what}`) } })
  const self: any = {
    addEventListener: (type: string, fn: any) => { on[type] = fn },
    location: new URL('https://site.test/sw.js'),
    skipWaiting: async () => {},
    registration: { showNotification: async (title: string, options: any) => { shown.push({ title, ...options }) } },
    clients: { claim: async () => {}, matchAll: async () => windows, openWindow: async (url: string) => { opened.push(String(url)) } },
    caches: forbidden('caches'), indexedDB: forbidden('indexedDB'), fetch: () => { throw new Error('The service worker fetched something') },
  }
  self.self = self
  vm.runInNewContext(readFileSync('public/sw.js', 'utf8'), Object.assign(self, { URL, Promise, JSON }))
  const fire = async (type: string, event: any) => { let wait: any; on[type]({ ...event, waitUntil: (p: any) => { wait = p } }); await wait }
  return { on, shown, opened, windows, fire }
}

it('npm run push:keys prints the three values to add, new each time', () => {
  const run = () => Object.fromEntries(execFileSync(process.execPath, ['scripts/push-keys.mjs'], { encoding: 'utf8' }).split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => l.split(/=(.*)/).slice(0, 2)))
  const a = run(), b = run()
  expect(Object.keys(a)).toEqual(['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'CRON_SECRET'])
  expect([a.VAPID_PUBLIC_KEY.length, a.VAPID_PRIVATE_KEY.length]).toEqual([87, 43])
  expect(a.CRON_SECRET).toMatch(/^[\w-]{43}$/)
  for (const k of Object.keys(a)) expect(a[k]).not.toBe(b[k])
})

describe('the service worker', () => {
  let w: ReturnType<typeof worker>
  beforeEach(() => { w = worker() })
  const push = (data: any) => w.fire('push', { data })
  const tap = async (url: unknown) => { const closed: number[] = []; await w.fire('notificationclick', { notification: { data: { url }, close: () => closed.push(1) } }); expect(closed).toEqual([1]) }

  it('exists where the page registers it', () => { expect(existsSync('public/sw.js')).toBe(true) })
  it('never sees a page load, so it cannot cache signed-in or admin pages', () => {
    expect(Object.keys(w.on).sort()).toEqual(['activate', 'install', 'notificationclick', 'push'])
    expect(readFileSync('public/sw.js', 'utf8')).not.toMatch(/caches|importScripts|respondWith/)
  })
  it('installs and starts without storing anything', async () => { await w.fire('install', {}); await w.fire('activate', {}) })
  it('shows the message it is sent', async () => {
    const { ttl, ...m } = messageFor([{ id: 'n', student_id: 's', student_kind: 'startup', kind: 'new_opportunity', opportunity_id: 'o1', title: 'Open Grant', deadline: '2027-01-15T22:59:00Z', created_at: '2027-01-03T22:59:00Z', clicked_at: null }], new Date('2027-01-04T08:30:00Z'))
    await push({ json: () => JSON.parse(JSON.stringify(m)) })
    expect(w.shown).toEqual([{ title: 'Open Grant', body: 'A new opportunity for startups. Closes Friday 15 January.', tag: 'new-o1', data: { url: '/o/o1' }, icon: '/icons/icon-192.png', badge: '/icons/badge-96.png' }])
    expect(size('public/icons/badge-96.png')).toBe('96x96')
  })
  it.each([[null], [{ json: () => { throw new Error('not JSON') } }], [{ json: () => null }], [{ json: () => ({ body: 'no title' }) }]])('still shows something when the message cannot be read (%#)', async (data) => {
    await push(data) // phones take permission away from sites that receive a message and show nothing
    expect(w.shown).toHaveLength(1)
    expect(w.shown[0]).toMatchObject({ title: 'Collective Labs', data: { url: '/account/notifications' } })
  })
  it.each([['/o/o1', '/o/o1'], ['/account/notifications', '/account/notifications'], ['/account/opportunities?view=mine', '/account/opportunities?view=mine']])('a tap on %s opens it', async (url, to) => {
    await tap(url)
    expect(w.opened).toEqual(['https://site.test' + to])
  })
  it.each(['https://evil.test/x', '//evil.test', '/\\evil.test', 'javascript:alert(1)', '/admin', '/admin/applicants', '/o/../admin', undefined, 5])('a tap on %j opens the dashboard instead', async (url) => {
    await tap(url)
    expect(w.opened).toEqual(['https://site.test/account'])
  })
  it('a tap uses the window that is already open', async () => {
    const seen: string[] = []
    w.windows.push({ url: 'https://site.test/account', navigate: async (u: string) => { seen.push('go ' + u); return w.windows[0] }, focus: async () => { seen.push('focus') } })
    await tap('/o/o1')
    expect(seen).toEqual(['focus', 'go https://site.test/o/o1']); expect(w.opened).toEqual([])
  })
  it('a tap still opens the page when the open window cannot be moved there', async () => {
    w.windows.push({ url: 'https://site.test/account', navigate: async () => { throw new Error('not controlled') }, focus: async () => {} })
    await tap('/o/o1')
    expect(w.opened).toEqual(['https://site.test/o/o1'])
  })
  it('leaves an exec\'s open admin window alone', async () => {
    w.windows.push({ url: 'https://site.test/admin/opportunities/new', navigate: async () => { throw new Error('moved the admin page') }, focus: async () => { throw new Error('focused it') } })
    await tap('/o/o1')
    expect(w.opened).toEqual(['https://site.test/o/o1'])
  })
})
