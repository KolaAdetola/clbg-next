'use server'
import { revalidatePath } from 'next/cache'
import { hashPassword, startAdminSession } from '@/lib/auth'
import { linkOwner, setAdminPassword } from '@/lib/admins'
import { MIN_ADMIN_PASSWORD } from '@/lib/people'

/** Open to anyone holding a working link. Uses the link up, sets the password and signs them in. */
export async function setPasswordAction(token: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (String(password ?? '').length < MIN_ADMIN_PASSWORD) return { ok: false, error: `Use a password of at least ${MIN_ADMIN_PASSWORD} characters.` }
  const who = await linkOwner(token)
  const a = who && await setAdminPassword(who, await hashPassword(password))
  if (!a) return { ok: false, error: 'This link has expired or was already used. Ask another admin for a new one.' }
  await startAdminSession(a)
  revalidatePath('/', 'layout')
  return { ok: true }
}
