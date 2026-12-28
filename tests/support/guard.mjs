// Sends the Neon driver to a local in-memory Postgres and refuses every real Neon host,
// so neither the tests nor `npm run test:app` can touch the live database.
export const TEST_URL = 'postgres://test:test@db.localtest.me/test'

/** `answer` handles the driver's requests. With `only`, every other address is refused too. */
export function guardFetch(answer, { only = false } = {}) {
  const real = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    const u = new URL(typeof input === 'string' ? input : input.url || String(input))
    if (u.hostname === 'api.localtest.me') return answer(init, real)
    if (only || /(^|\.)neon\.(tech|build)$/i.test(u.hostname)) throw new Error(`Blocked: tests must not reach ${u.hostname}`)
    return real(input, init)
  }
}

// Preloaded into `next dev` by scripts/test-app.mjs, which sets this port.
const port = process.env.TEST_DB_PORT
if (port) guardFetch((init, real) => real(`http://127.0.0.1:${port}/sql`, init))
