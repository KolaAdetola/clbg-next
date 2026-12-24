'use server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth'
import { hasDb, getOpportunity } from '@/lib/db'
import { siteOrigin } from '@/lib/request-info'
import * as people from '@/lib/applicants'
import { HELP, STAGES_APPLICANT, normaliseWhatsapp, validEmail, type ApplicantStage } from '@/lib/people'

type Result = { ok: boolean; error?: string }
const OFF = { ok: false, error: 'Applicant tracking needs the database (DATABASE_URL).' }
const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
const done = (id?: string) => { revalidatePath('/admin/applicants'); if (id) revalidatePath(`/admin/applicants/${id}`); revalidatePath('/account') }

export async function updateApplicantAction(id: string, f: { stage: string; assigned_admin_id: string; notes: string }): Promise<Result> {
  await requireAdmin()
  if (!hasDb) return OFF
  if (!(STAGES_APPLICANT as readonly string[]).includes(f.stage)) return { ok: false, error: 'Choose a stage.' }
  await people.updateApplicant(id, { stage: f.stage as ApplicantStage, assigned_admin_id: f.assigned_admin_id || null, notes: str(f.notes, 4000) || null })
  done(id)
  return { ok: true }
}

export async function addApplicantAction(f: { name: string; email: string; whatsapp: string; opportunity_id: string; applicant_type: string; team_name: string; idea: string; help: string[] }): Promise<Result & { id?: string }> {
  await requireAdmin()
  if (!hasDb) return OFF
  const name = str(f.name, 100), email = str(f.email, 200).toLowerCase()
  if (!name) return { ok: false, error: 'Enter their name.' }
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' }
  const whatsapp = f.whatsapp ? normaliseWhatsapp(f.whatsapp) : null
  if (f.whatsapp && !whatsapp) return { ok: false, error: 'That WhatsApp number does not look right. Use a format like 0803 123 4567.' }
  const o = await getOpportunity(f.opportunity_id)
  if (!o) return { ok: false, error: 'Choose an opportunity.' }
  const r = await people.addManually({
    name, email, whatsapp, opportunity_id: o.id, applicant_type: f.applicant_type === 'startup' ? 'startup' : 'student',
    team_name: str(f.team_name, 120) || null, idea: str(f.idea, 2000), help: (f.help || []).filter((h) => (HELP as readonly string[]).includes(h)),
  })
  if (r === 'exists') return { ok: false, error: 'This person is already on the list for that opportunity.' }
  done()
  return { ok: true }
}

/** A one-time link (1 hour) for the person to set a new password. The exec sends it on WhatsApp after confirming who they are. */
export async function createResetLinkAction(requestId: string): Promise<Result & { url?: string; whatsapp?: string | null; name?: string }> {
  const admin = await requireAdmin()
  if (!hasDb) return OFF
  const a = await people.getApplicant(requestId)
  if (!a) return { ok: false, error: 'Not found.' }
  const token = await people.createResetToken(a.student_id, admin.id)
  return { ok: true, url: `${await siteOrigin()}/account/reset/${token}`, whatsapp: a.whatsapp, name: a.name }
}
