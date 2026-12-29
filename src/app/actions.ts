'use server'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { requireAdmin, signIn, signOut } from '@/lib/auth'
import { retryAfter, recordFailure, clearFailures } from '@/lib/ratelimit'
import * as db from '@/lib/db'
import { parseAudience } from '@/lib/people'
import type { OppInput } from '@/lib/types'

const clean = (o: OppInput): OppInput => {
  if (!o.title?.trim()) throw new Error('Title is required')
  if (isNaN(new Date(o.deadline).getTime())) throw new Error('A valid deadline is required')
  if (o.external_url && !/^https?:\/\//i.test(o.external_url)) throw new Error('The apply link must start with https://')
  return {
    ...o,
    title: o.title.trim().slice(0, 200),
    organiser: o.organiser?.slice(0, 200) || null,
    description: o.description?.slice(0, 4000) || null,
    offer: o.offer?.slice(0, 300) || null,
    eligibility: o.eligibility?.slice(0, 300) || null,
    external_url: o.external_url?.trim() || null,
    sectors: (o.sectors || []).map((s) => s.trim()).filter(Boolean).slice(0, 12),
    stages: o.stages || [],
    audience: o.audience === undefined ? undefined : parseAudience(o.audience),
    status: (['draft', 'published', 'closed'].includes(o.status as string) ? o.status : 'draft') as any,
  }
}
const refresh = () => { revalidatePath('/'); revalidatePath('/admin', 'layout') }

export async function loginAction(email: string, password: string) {
  const h = await headers()
  // Vercel sets x-forwarded-for itself, so the first entry is the real client IP there
  const ip = h.get('x-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip') || 'local'
  const key = String(email || '').trim().toLowerCase()
  const wait = retryAfter('admin', ip, key)
  if (wait) return { ok: false, error: `Too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? 's' : ''}.` }
  const ok = await signIn(email, password)
  if (ok) clearFailures('admin', ip, key); else recordFailure('admin', ip, key)
  return { ok, error: '' }
}
export async function logoutAction() { await signOut(); revalidatePath('/', 'layout') }

export async function saveOpportunityAction(o: OppInput) {
  await requireAdmin()
  try { await db.saveOpportunity(clean(o)); refresh(); return { ok: true } } catch (e: any) { return { ok: false, error: e.message } }
}
export async function setStatusAction(id: string, status: string) {
  await requireAdmin(); await db.setStatus(id, status); refresh()
}
export async function deleteOpportunityAction(id: string) {
  await requireAdmin(); await db.deleteOpportunity(id); refresh()
}
export async function importAction(list: OppInput[]) {
  await requireAdmin()
  let items: OppInput[]
  // validate every row first, so a bad row cannot leave a half-finished import
  try { items = list.slice(0, 200).map((o) => clean({ ...o, status: 'draft' })) } catch (e: any) { return { ok: false, error: e.message } }
  for (const o of items) await db.saveOpportunity(o)
  refresh(); return { ok: true, n: items.length }
}
export async function resetDemoAction() { await requireAdmin(); await db.resetDemo(); refresh() }
