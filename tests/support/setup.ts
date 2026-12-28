import { vi } from 'vitest'
import { guardFetch, TEST_URL } from './guard.mjs'
import { startLocalNeon } from './neon-local.mjs'

process.env.DATABASE_URL = TEST_URL
process.env.AUTH_SECRET = 'test-secret-test-secret-test-secret-0123'
process.env.NEXT_PUBLIC_SITE_URL = 'https://site.test'

// One database per test file, in this process
const local = await startLocalNeon()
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
