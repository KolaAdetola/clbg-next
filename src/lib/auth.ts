import 'server-only'
import { cache } from 'react'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { getAdminByEmail, hasDb } from './db'
import { getAdmin, stamp, type Admin } from './admins'
import { getStudent, type StudentRow } from './applicants'
import { claimDevice, forgetDevice } from './push'
import { safeNext } from './request-info'
import { authSecret } from './secret'

/*
 * Two kinds of session, each in its own cookie and each signed for its own role:
 *  - admin:   cookie clbg_admin,   audience "admin",   role "admin"
 *  - student: cookie clbg_student, audience "student", role "student"
 * Admin checks (middleware, admin layout, every server action, the CSV download) accept only the first.
 * A student token cannot pass them, even if someone copies it into the admin cookie, because the
 * audience and role are part of the signed token.
 * An admin session is also checked against the account each time: it ends when that admin is removed, or when
 * their password changes (`v` is the password it was made with). Older sessions carry no `v`, so those admins sign in once more.
 */
export const COOKIE = 'clbg_admin'
export const STUDENT_COOKIE = 'clbg_student'
export type Role = 'admin' | 'student'
export type AdminSession = { role: 'admin'; id: string | null; email: string }
export type StudentSession = { role: 'student'; id: string; email: string; name: string }

const key = () => new TextEncoder().encode(authSecret())
const WEEK = 60 * 60 * 24 * 7
const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: WEEK }

async function issue(role: Role, claims: Record<string, string>, cookie: string) {
  const token = await new SignJWT({ ...claims, role }).setProtectedHeader({ alg: 'HS256' })
    .setAudience(role).setIssuedAt().setExpirationTime('7d').sign(key())
  ;(await cookies()).set(cookie, token, cookieOpts)
}

async function read(cookie: string, role: Role) {
  const token = (await cookies()).get(cookie)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key(), { audience: role, algorithms: ['HS256'] })
    return payload.role === role ? payload : null
  } catch { return null }
}

/* ---------- admins ---------- */
/** Read once per request. In demo mode there are no accounts to check. */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  const p = await read(COOKIE, 'admin')
  if (!p) return null
  if (!hasDb) return { role: 'admin', id: null, email: String(p.email) }
  const a = await getAdmin(p.sub)
  return a && p.v === stamp(a) ? { role: 'admin', id: a.id, email: a.email } : null
})

/** Every admin page calls this before it reads anything. The layout alone is not enough: it does not run again when someone moves between admin pages. */
export async function adminPage(): Promise<AdminSession> {
  return (await getAdminSession()) ?? redirect('/admin/login')
}

export const startAdminSession = (a: Admin) => issue('admin', { sub: a.id, email: a.email, v: stamp(a) }, COOKIE)

/** Every admin server action calls this. Throws for students and signed-out visitors. */
export async function requireAdmin(): Promise<AdminSession> {
  const s = await getAdminSession()
  if (!s) throw new Error('Not signed in as an admin')
  return s
}

export async function signIn(email: string, password: string): Promise<boolean> {
  email = (email || '').trim().toLowerCase()
  if (!hasDb) { await issue('admin', { email: email || 'demo-admin@collectivelab.local' }, COOKIE); return true }
  const a = await getAdminByEmail(email)
  // compare against a dummy hash when there is no such admin, or no password yet, to keep timing similar
  const ok = await bcrypt.compare(password || '', a?.password_hash.startsWith('$2') ? a.password_hash : DUMMY_HASH)
  if (!a || !ok) return false
  await startAdminSession(a)
  return true
}

export async function signOut() { (await cookies()).delete(COOKIE) }

/* ---------- students ---------- */
export async function getStudentSession(): Promise<StudentSession | null> {
  if (!hasDb) return null // accounts need the database
  const p = await read(STUDENT_COOKIE, 'student')
  return p?.sub ? { role: 'student', id: String(p.sub), email: String(p.email), name: String(p.name || '') } : null
}

/** The signed-in person's account, or null when signed out or deleted on another device. Read once per request. */
export const currentStudent = cache(async (): Promise<StudentRow | null> => {
  const s = await getStudentSession()
  return s ? getStudent(s.id) : null
})

/** They have said whether they are a startup or a developer, and agreed that Apply taps are recorded. Phone notifications need no more than this. */
export const hasType = (s: StudentRow) => !!(s.kind && s.tracking_consent_at)
/** They have answered everything asked after sign-up: also their level, faculty and department, or that they are not a Nile student. */
export const isReady = (s: StudentRow) => hasType(s) && s.nile_student != null

/** Where to go once signed in: the questions first if any is still unanswered, then the page they came from. */
export const afterSignIn = (s: StudentRow, next?: string) =>
  isReady(s) ? safeNext(next) : `/account/welcome?next=${encodeURIComponent(safeNext(next))}`

/** A student session whose account still exists. */
export async function getLiveStudent(): Promise<StudentSession | null> {
  return (await currentStudent()) ? getStudentSession() : null
}

// Phone notifications follow who is signed in on the device. A problem there never stops anyone signing in or out.
const quietly = (p: Promise<void>) => p.catch((e) => console.error('Phone notifications:', e?.message))

export async function startStudentSession(s: { id: string; email: string; name: string }) {
  await quietly(claimDevice(s.id))
  await issue('student', { sub: s.id, email: s.email, name: s.name }, STUDENT_COOKIE)
}

export async function signOutStudent() {
  await quietly(forgetDevice())
  ;(await cookies()).delete(STUDENT_COOKIE)
}

export const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5G0pS1vqJ3m8mVwTq4h7xk5uH9F0y2y'
export const hashPassword = (pw: string) => bcrypt.hash(pw, 12)
export const checkPassword = (pw: string, hash: string | null | undefined) => bcrypt.compare(pw || '', hash || DUMMY_HASH)
