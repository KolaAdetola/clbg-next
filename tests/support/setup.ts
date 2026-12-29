import { readFileSync } from 'node:fs'
import { inject, vi } from 'vitest'
import { guardFetch, TEST_URL } from './guard.mjs'
import { startLocalNeon } from './neon-local.mjs'

process.env.DATABASE_URL = TEST_URL
process.env.AUTH_SECRET = 'test-secret-test-secret-test-secret-0123'
process.env.NEXT_PUBLIC_SITE_URL = 'https://site.test'
process.env.VAPID_PUBLIC_KEY = 'test-public-key'
process.env.VAPID_PRIVATE_KEY = 'test-private-key'

// One database per test file, in this process
const local = await startLocalNeon(new Blob([readFileSync(inject('snapshot' as never) as string)]))
guardFetch(async (init: any) => { const r = await local.handle(init.body); return new Response(r.body, { status: r.status }) }, { only: true })

// `sent` is every phone message a test caused; `push` answers in place of the push service and may throw
const world = { jar: new Map<string, string>(), ip: '10.0.0.1', loadSchema: local.loadSchema, sent: [] as any[], push: null as null | ((endpoint: string) => unknown), after: [] as (() => unknown)[] }
;(globalThis as any).__world = world

vi.mock('next/cache', () => ({ revalidatePath: () => {}, revalidateTag: () => {} }))
vi.mock('next/headers', () => {
  const w = () => (globalThis as any).__world
  return {
    headers: async () => new Headers({ 'x-forwarded-for': w().ip, host: 'site.test' }),
    cookies: async () => ({
      get: (n: string) => (w().jar.has(n) ? { name: n, value: w().jar.get(n) } : undefined),
      set: (n: string, v: string) => { w().jar.set(n, v) },
      delete: (n: string) => { w().jar.delete(n) },
    }),
  }
})

// Work an action leaves for after its response. afterResponse() in helpers.ts runs it.
vi.mock('next/server', async (original) => ({ ...(await original() as any), after: (fn: () => unknown) => { (globalThis as any).__world.after.push(fn) } }))

// Phone messages are recorded, never sent: web-push talks to the push services over the network itself, past the fetch guard
vi.mock('web-push', () => {
  const sendNotification = async (sub: any, payload: string, options: any) => {
    const w = (globalThis as any).__world
    await w.push?.(sub.endpoint)
    w.sent.push({ endpoint: sub.endpoint, keys: sub.keys, options, ...JSON.parse(payload) })
    return { statusCode: 201 }
  }
  return { sendNotification, default: { sendNotification } }
})

// Real password hashing at its lowest cost, so tests that sign up many people stay quick
vi.mock('bcryptjs', async (original) => {
  const real: any = await original()
  const quick = { ...(real.default || real), hash: (pw: string) => (real.default || real).hash(pw, 4) }
  return { ...real, default: quick, hash: quick.hash }
})
