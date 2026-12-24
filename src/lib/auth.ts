import 'server-only'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import { getAdminByEmail, hasDb } from './db'

export const COOKIE = 'clbg_admin'
const secretStr = process.env.AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-secret-change-me-please-0123456789')
const key = () => {
  if (!secretStr) throw new Error('AUTH_SECRET is not set')
  return new TextEncoder().encode(secretStr)
}

export async function getSession(): Promise<{ email: string } | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  try { const { payload } = await jwtVerify(token, key()); return { email: String(payload.email) } } catch { return null }
}

export async function requireAdmin() {
  const s = await getSession()
  if (!s) throw new Error('Not signed in')
  return s
}

export async function signIn(email: string, password: string): Promise<boolean> {
  email = (email || '').trim().toLowerCase()
  if (hasDb) {
    const a = await getAdminByEmail(email)
    // compare against a dummy hash when the user does not exist, to keep timing similar
    const hash = a?.password_hash || '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5G0pS1vqJ3m8mVwTq4h7xk5uH9F0y2y'
    const ok = await bcrypt.compare(password || '', hash)
    if (!a || !ok) return false
  }
  const token = await new SignJWT({ email: email || 'demo-admin@collectivelabs.local' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(key())
  ;(await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7 })
  return true
}

export async function signOut() { (await cookies()).delete(COOKIE) }
