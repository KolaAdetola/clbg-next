'use server'
import { revalidatePath } from 'next/cache'
import { checkPassword, hashPassword, requireAdmin, startAdminSession } from '@/lib/auth'
import { addAdmin, getAdmin, makeLinkToken, removeAdmin, setAdminPassword, type Admin } from '@/lib/admins'
import { hasDb } from '@/lib/db'
import { MIN_ADMIN_PASSWORD, validEmail } from '@/lib/people'
import { clearFailures, recordFailure, retryAfter, tooMany } from '@/lib/ratelimit'
import { clientIp, siteOrigin } from '@/lib/request-info'

type Result = { ok: boolean; error?: string }
const OFF = { ok: false, error: 'Admin accounts need the database (DATABASE_URL).' }
const GONE = { ok: false, error: 'This person is no longer an admin.' }
const linkFor = async (a: Admin) => `${await siteOrigin()}/admin/set-password/${makeLinkToken(a)}`

/** Adds someone and returns the link they set their password with. The exec sends it to them. */
export async function addAdminAction(email: string): Promise<Result & { email?: string; url?: string }> {
  await requireAdmin()
  if (!hasDb) return OFF
  const e = String(email ?? '').trim().toLowerCase()
  if (e.length > 200 || !validEmail(e)) return { ok: false, error: 'Enter a valid email address.' }
  const a = await addAdmin(e)
  if (!a) return { ok: false, error: `${e} is already an admin.` }
  revalidatePath('/admin/admins')
  return { ok: true, email: a.email, url: await linkFor(a) }
}

/** A link for someone who has not set a password yet, or forgot theirs. Their password now keeps working until the link is used. */
export async function adminLinkAction(id: string): Promise<Result & { url?: string }> {
  await requireAdmin()
  if (!hasDb) return OFF
  const a = await getAdmin(id)
  return a ? { ok: true, url: await linkFor(a) } : GONE
}

export async function removeAdminAction(id: string): Promise<Result> {
  const me = await requireAdmin()
  if (!hasDb) return OFF
  if (String(id).toLowerCase() === me.id) return { ok: false, error: 'You cannot remove yourself. Ask another admin.' }
  if (!(await removeAdmin(id, me.id!))) return GONE
  revalidatePath('/admin', 'layout')
  return { ok: true }
}

/** Ends every other session of this admin, because a session only lasts as long as the password it was made with. */
export async function changePasswordAction(current: string, password: string): Promise<Result> {
  const me = await requireAdmin()
  if (!hasDb) return OFF
  const a = await getAdmin(me.id), ip = await clientIp()
  if (!a) return GONE
  const wait = retryAfter('admin', ip, a.email)
  if (wait) return { ok: false, error: tooMany(wait) }
  if (!(await checkPassword(String(current ?? ''), a.password_hash))) { recordFailure('admin', ip, a.email); return { ok: false, error: 'That is not your current password.' } }
  if (String(password ?? '').length < MIN_ADMIN_PASSWORD) return { ok: false, error: `Use a password of at least ${MIN_ADMIN_PASSWORD} characters.` }
  const now = await setAdminPassword(a, await hashPassword(password))
  if (!now) return { ok: false, error: 'Your password was just changed somewhere else. Reload the page and sign in again.' }
  clearFailures('admin', ip, a.email)
  await startAdminSession(now)
  return { ok: true }
}
