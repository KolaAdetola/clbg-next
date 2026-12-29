import { readFileSync } from 'node:fs'
import { inject, vi } from 'vitest'
import { guardFetch, TEST_URL } from './guard.mjs'
import { startLocalNeon } from './neon-local.mjs'

process.env.DATABASE_URL = TEST_URL
process.env.AUTH_SECRET = 'test-secret-test-secret-test-secret-0123'
process.env.NEXT_PUBLIC_SITE_URL = 'https://site.test'

// One database per test file, in this process
const local = await startLocalNeon(new Blob([readFileSync(inject('snapshot' as never) as string)]))
guardFetch(async (init: any) => { const r = await local.handle(init.body); return new Response(r.body, { status: r.status }) }, { only: true })

const world = { jar: new Map<string, string>(), ip: '10.0.0.1', loadSchema: local.loadSchema }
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

// Real password hashing at its lowest cost, so tests that sign up many people stay quick
vi.mock('bcryptjs', async (original) => {
  const real: any = await original()
  const quick = { ...(real.default || real), hash: (pw: string) => (real.default || real).hash(pw, 4) }
  return { ...real, default: quick, hash: quick.hash }
})
