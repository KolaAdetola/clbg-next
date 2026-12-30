import 'server-only'

/** Signs sessions and password links. Local development works without one; a live site must set AUTH_SECRET. */
export function authSecret(): string {
  const s = process.env.AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-secret-change-me-please-0123456789')
  if (!s) throw new Error('AUTH_SECRET is not set')
  return s
}
