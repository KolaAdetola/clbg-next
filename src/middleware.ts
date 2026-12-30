import { NextResponse, type NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

// /admin/* needs an admin session: a token in the admin cookie, signed for the "admin" audience with role "admin".
// A student session (its own cookie, audience "student") never passes, so students are sent to the admin login.
// Whether the admin still has an account is checked by each page and action (src/lib/auth.ts), which can read the database.
export async function middleware(req: NextRequest) {
  if (/^\/admin\/(login|set-password\/[^/]+)$/.test(req.nextUrl.pathname)) return NextResponse.next()
  const token = req.cookies.get('clbg_admin')?.value
  const secret = process.env.AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-secret-change-me-please-0123456789')
  try {
    if (!token || !secret) throw new Error('no session')
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { audience: 'admin', algorithms: ['HS256'] })
    if (payload.role !== 'admin') throw new Error('not an admin')
    return NextResponse.next()
  } catch {
    return NextResponse.redirect(new URL('/admin/login', req.url))
  }
}
export const config = { matcher: ['/admin/:path*'] }
