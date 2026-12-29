import 'server-only'
import { headers } from 'next/headers'

// Vercel sets x-forwarded-for itself, so the first entry is the real client IP there
export async function clientIp() {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip') || 'local'
}

// The site's own address, for links an admin sends (password reset). NEXT_PUBLIC_SITE_URL wins when set.
export async function siteOrigin() {
  const env = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')
  if (env) return env
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000'
  return `${h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https')}://${host}`
}

/**
 * Only our own pages are followed after sign-in, never another site or the admin area. The address is
 * resolved first, the way a browser does it, so "/a/..//evil.com" and "/\\evil.com" are seen for what they are.
 */
export function safeNext(n?: string | null): string {
  const home = '/account'
  if (!n || !n.startsWith('/')) return home
  try {
    const u = new URL(n, 'http://x')
    if (u.origin !== 'http://x' || u.pathname.includes('//') || /^\/admin(\/|$)/i.test(u.pathname)) return home
    return u.pathname + u.search + u.hash
  } catch { return home }
}
